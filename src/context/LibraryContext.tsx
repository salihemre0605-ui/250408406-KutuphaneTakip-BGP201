import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Book, Loan, NewBook, NewStudent, Student } from '../types';
import { useAuth } from './AuthContext';
import {
  changeBookCopies,
  changeBookCover,
  lendBook as lendBookInDb,
  returnBook as returnBookInDb,
  subscribeToLoans,
  createBook,
  createStudent,
  removeBook,
  removeStudent,
  seedSampleData,
  subscribeToBooks,
  subscribeToStudents,
} from '../services/libraryService';

// Context üzerinden tüm ekranlara açtığımız veri ve fonksiyonlar
interface LibraryContextValue {
  books: Book[];
  students: Student[];
  loans: Loan[];
  isLoading: boolean; // Firestore'dan ilk veri bekleniyor mu
  error: string | null;
  addBook: (book: NewBook) => Promise<void>;
  addStudent: (student: NewStudent) => Promise<void>;
  deleteBook: (bookId: string) => Promise<void>;
  deleteStudent: (studentId: string) => Promise<void>;
  updateBookCopies: (bookId: string, totalCopies: number, availableCopies: number) => Promise<void>;
  updateBookCover: (bookId: string, coverUrl: string) => Promise<void>;
  lendBook: (bookId: string, student: Student) => Promise<void>;
  returnBook: (loanId: string) => Promise<void>;
  loadSampleData: () => Promise<void>;
  getBookById: (id: string) => Book | undefined;
  isStudentNoTaken: (studentNo: string) => boolean;
  getActiveLoans: (filter?: { bookId?: string; studentId?: string }) => Loan[];
}

const LibraryContext = createContext<LibraryContextValue | undefined>(undefined);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [books, setBooks] = useState<Book[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Kullanıcı değişince (giriş/çıkış) Firestore dinlemesini baştan kur
  useEffect(() => {
    if (!user) {
      setBooks([]);
      setStudents([]);
      setLoans([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    // Üç koleksiyonun da ilk verisi gelince "yükleniyor" durumunu kapatıyoruz
    let booksLoaded = false;
    let studentsLoaded = false;
    let loansLoaded = false;
    const finishLoading = () => {
      if (booksLoaded && studentsLoaded && loansLoaded) setIsLoading(false);
    };
    const handleError = (message: string) => {
      setError(message);
      setIsLoading(false);
    };

    const unsubscribeBooks = subscribeToBooks(
      user.uid,
      (data) => {
        setBooks(data);
        booksLoaded = true;
        finishLoading();
      },
      handleError,
    );
    const unsubscribeStudents = subscribeToStudents(
      user.uid,
      (data) => {
        setStudents(data);
        studentsLoaded = true;
        finishLoading();
      },
      handleError,
    );

    const unsubscribeLoans = subscribeToLoans(
      user.uid,
      (data) => {
        setLoans(data);
        loansLoaded = true;
        finishLoading();
      },
      handleError,
    );

    // Çıkış yapılınca eski kullanıcının dinlemeleri kapatılır
    return () => {
      unsubscribeBooks();
      unsubscribeStudents();
      unsubscribeLoans();
    };
  }, [user]);

  // Yazma işlemleri giriş yapmış kullanıcının kimliğiyle (uid) yapılır
  const requireUid = (): string => {
    if (!user) throw new Error('Oturum açık değil.');
    return user.uid;
  };

  // Not: Ekle/sil/güncelle sonrası listeyi elle güncellemiyoruz.
  // Firestore değişince onSnapshot yeni listeyi kendisi gönderiyor.
  const value: LibraryContextValue = {
    books,
    students,
    loans,
    isLoading,
    error,
    addBook: (book) => createBook(requireUid(), book),
    addStudent: (student) => createStudent(requireUid(), student),
    deleteBook: (bookId) => removeBook(requireUid(), bookId),
    deleteStudent: (studentId) => removeStudent(requireUid(), studentId),
    updateBookCopies: (bookId, total, available) =>
      changeBookCopies(requireUid(), bookId, total, available),
    updateBookCover: (bookId, coverUrl) => changeBookCover(requireUid(), bookId, coverUrl),
    lendBook: (bookId, student) => lendBookInDb(requireUid(), bookId, student),
    returnBook: (loanId) => returnBookInDb(requireUid(), loanId),
    loadSampleData: () => seedSampleData(requireUid()),
    getBookById: (id) => books.find((b) => b.id === id),
    isStudentNoTaken: (studentNo) => students.some((s) => s.studentNo === studentNo),
    // İade edilmemiş ödünçler; istenirse belirli bir kitap veya öğrenci için
    getActiveLoans: (filter = {}) =>
      loans.filter(
        (loan) =>
          loan.returnedAt === null &&
          (!filter.bookId || loan.bookId === filter.bookId) &&
          (!filter.studentId || loan.studentId === filter.studentId),
      ),
  };

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

// Ekranlar context'e bu hook ile erişir: const { books } = useLibrary();
export function useLibrary(): LibraryContextValue {
  const context = useContext(LibraryContext);
  if (!context) {
    throw new Error('useLibrary, LibraryProvider içinde kullanılmalıdır.');
  }
  return context;
}
