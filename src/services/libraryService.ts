import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { FirebaseError } from 'firebase/app';
import { db } from './firebase';
import { getDbErrorMessage, getErrorMessage } from './errors';
import type { Book, Loan, NewBook, NewStudent, Student } from '../types';
import { LOAN_DAYS, addDays } from '../utils/date';
import { SAMPLE_BOOKS, SAMPLE_STUDENTS } from '../constants/sampleData';

// Veritabanı yapısı: her görevlinin verisi kendi kullanıcı kimliği (uid) altında durur.
//   users/{uid}/books/{kitapId}
//   users/{uid}/students/{ogrenciId}
//   users/{uid}/loans/{oduncId}
const booksCollection = (uid: string) => collection(db, 'users', uid, 'books');
const studentsCollection = (uid: string) => collection(db, 'users', uid, 'students');
const loansCollection = (uid: string) => collection(db, 'users', uid, 'loans');

// Yazma işlemlerini sarar: Firebase hatasını Türkçe mesajlı Error'a çevirir.
// Kendi fırlattığımız hatalar ("Rafta kitap kalmadı" gibi) mesajıyla aynen geçer.
async function runDbAction(action: () => Promise<unknown>): Promise<void> {
  try {
    await action();
  } catch (error) {
    throw new Error(
      error instanceof FirebaseError ? getDbErrorMessage(error) : getErrorMessage(error),
    );
  }
}

// ---------- LİSTELEME (gerçek zamanlı) ----------

// onSnapshot: koleksiyonu dinler. Veri her değiştiğinde onData yeniden çalışır.
export function subscribeToBooks(
  uid: string,
  onData: (books: Book[]) => void,
  onError: (message: string) => void,
): Unsubscribe {
  const q = query(booksCollection(uid), orderBy('createdAt', 'desc')); // en yeni en üstte
  return onSnapshot(
    q,
    (snapshot) => {
      // Belgenin id'si verinin içinde değil, ayrı durur; ikisini birleştiriyoruz.
      const books = snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Book, 'id'>) }));
      onData(books);
    },
    (error) => onError(getDbErrorMessage(error)),
  );
}

export function subscribeToStudents(
  uid: string,
  onData: (students: Student[]) => void,
  onError: (message: string) => void,
): Unsubscribe {
  const q = query(studentsCollection(uid), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const students = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Student, 'id'>),
      }));
      onData(students);
    },
    (error) => onError(getDbErrorMessage(error)),
  );
}

export function subscribeToLoans(
  uid: string,
  onData: (loans: Loan[]) => void,
  onError: (message: string) => void,
): Unsubscribe {
  const q = query(loansCollection(uid), orderBy('loanDate', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const loans = snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Loan, 'id'>) }));
      onData(loans);
    },
    (error) => onError(getDbErrorMessage(error)),
  );
}

// ---------- EKLEME ----------

export function createBook(uid: string, book: NewBook): Promise<void> {
  return runDbAction(() =>
    addDoc(booksCollection(uid), {
      ...book,
      availableCopies: book.totalCopies, // yeni kitabın hepsi rafta
      createdAt: Date.now(),
    }),
  );
}

export function createStudent(uid: string, student: NewStudent): Promise<void> {
  return runDbAction(() => addDoc(studentsCollection(uid), { ...student, createdAt: Date.now() }));
}

// ---------- GÜNCELLEME ----------

export function changeBookCopies(
  uid: string,
  bookId: string,
  totalCopies: number,
  availableCopies: number,
): Promise<void> {
  return runDbAction(() =>
    updateDoc(doc(db, 'users', uid, 'books', bookId), { totalCopies, availableCopies }),
  );
}

export function changeBookCover(uid: string, bookId: string, coverUrl: string): Promise<void> {
  return runDbAction(() => updateDoc(doc(db, 'users', uid, 'books', bookId), { coverUrl }));
}

// ---------- ÖDÜNÇ VERME / İADE ----------

// Transaction: içindeki okuma ve yazmalar "ya hep ya hiç" çalışır.
// Aynı anda iki kişi son kitabı ödünç vermeye çalışsa bile stok eksiye düşmez.
export function lendBook(uid: string, bookId: string, student: Student): Promise<void> {
  return runDbAction(() =>
    runTransaction(db, async (transaction) => {
      const bookRef = doc(db, 'users', uid, 'books', bookId);
      const bookSnap = await transaction.get(bookRef);
      if (!bookSnap.exists()) throw new Error('Kitap bulunamadı.');

      const book = bookSnap.data() as Omit<Book, 'id'>;
      if (book.availableCopies <= 0) throw new Error('Rafta bu kitaptan kalmadı.');

      const now = Date.now();
      transaction.update(bookRef, { availableCopies: book.availableCopies - 1 });
      transaction.set(doc(loansCollection(uid)), {
        bookId,
        studentId: student.id,
        bookTitle: book.title,
        studentName: `${student.firstName} ${student.lastName}`,
        studentNo: student.studentNo,
        loanDate: now,
        dueDate: addDays(now, LOAN_DAYS),
        returnedAt: null,
      });
    }),
  );
}

export function returnBook(uid: string, loanId: string): Promise<void> {
  return runDbAction(() =>
    runTransaction(db, async (transaction) => {
      // Transaction kuralı: önce tüm okumalar, sonra tüm yazmalar
      const loanRef = doc(db, 'users', uid, 'loans', loanId);
      const loanSnap = await transaction.get(loanRef);
      if (!loanSnap.exists()) throw new Error('Ödünç kaydı bulunamadı.');

      const loan = loanSnap.data() as Omit<Loan, 'id'>;
      if (loan.returnedAt !== null) throw new Error('Bu kitap zaten iade edilmiş.');

      const bookRef = doc(db, 'users', uid, 'books', loan.bookId);
      const bookSnap = await transaction.get(bookRef);

      transaction.update(loanRef, { returnedAt: Date.now() });
      // Kitap bu arada silinmediyse rafa geri koy
      if (bookSnap.exists()) {
        const book = bookSnap.data() as Omit<Book, 'id'>;
        transaction.update(bookRef, { availableCopies: book.availableCopies + 1 });
      }
    }),
  );
}

// ---------- SİLME ----------

export function removeBook(uid: string, bookId: string): Promise<void> {
  return runDbAction(() => deleteDoc(doc(db, 'users', uid, 'books', bookId)));
}

export function removeStudent(uid: string, studentId: string): Promise<void> {
  return runDbAction(() => deleteDoc(doc(db, 'users', uid, 'students', studentId)));
}

// ---------- ÖRNEK VERİ ----------

// Boş bir hesaba örnek kitap ve öğrencileri tek seferde (batch) ekler.
export function seedSampleData(uid: string): Promise<void> {
  return runDbAction(() => {
    const batch = writeBatch(db);
    const now = Date.now();
    SAMPLE_BOOKS.forEach((book, i) => {
      batch.set(doc(booksCollection(uid)), { ...book, createdAt: now - i });
    });
    SAMPLE_STUDENTS.forEach((student, i) => {
      batch.set(doc(studentsCollection(uid)), { ...student, createdAt: now - i });
    });
    return batch.commit();
  });
}
