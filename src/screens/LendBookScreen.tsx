import React, { useMemo, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import type { RootStackScreenProps } from '../navigation/types';
import type { Student } from '../types';
import { useLibrary } from '../context/LibraryContext';
import StudentCard from '../components/StudentCard';
import SearchBar from '../components/SearchBar';
import EmptyState from '../components/EmptyState';
import LoadingView from '../components/LoadingView';
import { matchesQuery } from '../utils/search';
import { LOAN_DAYS, addDays, formatDate } from '../utils/date';
import { getErrorMessage } from '../services/errors';
import { COLORS, FONT_SIZES, RADIUS, SPACING } from '../constants/theme';

type Props = RootStackScreenProps<'LendBook'>;

// Kitabın kime ödünç verileceği seçilir
export default function LendBookScreen({ route, navigation }: Props) {
  const { bookId } = route.params;
  const { students, getBookById, getActiveLoans, lendBook } = useLibrary();
  const book = getBookById(bookId);
  const [query, setQuery] = useState('');
  const [isLending, setIsLending] = useState(false);

  const filteredStudents = useMemo(
    () =>
      students.filter((s) =>
        matchesQuery([`${s.firstName} ${s.lastName}`, s.studentNo, s.department], query),
      ),
    [students, query],
  );

  if (!book) {
    return <EmptyState message="Kitap bulunamadı." />;
  }
  if (isLending) {
    return <LoadingView message="Ödünç kaydı oluşturuluyor..." />;
  }

  const dueDateText = formatDate(addDays(Date.now(), LOAN_DAYS));

  const handleSelect = (student: Student) => {
    // Aynı öğrenci aynı kitabı iade etmeden ikinci kez alamaz
    const alreadyHas = getActiveLoans({ bookId: book.id, studentId: student.id }).length > 0;
    if (alreadyHas) {
      Alert.alert('Ödünç verilemez', 'Bu öğrencide bu kitap zaten var.');
      return;
    }

    const name = `${student.firstName} ${student.lastName}`;
    Alert.alert(
      'Ödünç ver',
      `"${book.title}" kitabı ${name} adlı öğrenciye verilsin mi?\nSon teslim: ${dueDateText}`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Ödünç Ver',
          onPress: async () => {
            setIsLending(true);
            try {
              await lendBook(book.id, student);
              Alert.alert('Başarılı', `Kitap ${name} adlı öğrenciye verildi.`);
              navigation.goBack();
            } catch (error) {
              Alert.alert('Ödünç verilemedi', getErrorMessage(error));
              setIsLending(false);
            }
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.bookInfo}>
        <Text style={styles.bookTitle}>{book.title}</Text>
        <Text style={styles.bookMeta}>
          Rafta: {book.availableCopies} · Süre: {LOAN_DAYS} gün (son teslim {dueDateText})
        </Text>
      </View>

      <Text style={styles.hint}>Öğrenci seçin:</Text>
      <SearchBar value={query} onChangeText={setQuery} placeholder="Ad, numara veya bölüm ara" />

      <FlatList
        data={filteredStudents}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <StudentCard student={item} onPress={() => handleSelect(item)} />
        )}
        ListEmptyComponent={
          <EmptyState
            message={
              students.length === 0
                ? 'Kayıtlı öğrenci yok. Önce Öğrenciler sekmesinden öğrenci ekleyin.'
                : 'Aramanıza uygun öğrenci bulunamadı.'
            }
          />
        }
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  bookInfo: {
    backgroundColor: COLORS.primaryLight,
    margin: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
  bookTitle: { fontSize: FONT_SIZES.lg, fontWeight: '700', color: COLORS.primary },
  bookMeta: { fontSize: FONT_SIZES.sm, color: COLORS.text, marginTop: SPACING.xs },
  hint: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
  },
  list: { paddingHorizontal: SPACING.md, paddingBottom: SPACING.lg },
});
