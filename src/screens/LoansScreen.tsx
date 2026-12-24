import React, { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Loan } from '../types';
import { useLibrary } from '../context/LibraryContext';
import LoanCard from '../components/LoanCard';
import EmptyState from '../components/EmptyState';
import LoadingView from '../components/LoadingView';
import { isOverdue } from '../utils/date';
import { getErrorMessage } from '../services/errors';
import { COLORS, FONT_SIZES, RADIUS, SPACING } from '../constants/theme';

type LoanFilter = 'active' | 'overdue' | 'returned';

const FILTERS: { key: LoanFilter; label: string }[] = [
  { key: 'active', label: 'Aktif' },
  { key: 'overdue', label: 'Geciken' },
  { key: 'returned', label: 'İade Edilen' },
];

// Her filtre için boş liste mesajı
const EMPTY_MESSAGES: Record<LoanFilter, string> = {
  active: 'Şu an ödünçte kitap yok. Kitap detayından "Ödünç Ver" ile başlayabilirsiniz.',
  overdue: 'Geciken kitap yok. 👍',
  returned: 'Henüz iade edilen kitap yok.',
};

function matchesLoanFilter(loan: Loan, filter: LoanFilter): boolean {
  const isReturned = loan.returnedAt !== null;
  if (filter === 'returned') return isReturned;
  if (filter === 'overdue') return !isReturned && isOverdue(loan.dueDate);
  return !isReturned;
}

export default function LoansScreen() {
  const { loans, isLoading, error, returnBook } = useLibrary();
  const [filter, setFilter] = useState<LoanFilter>('active');

  const filteredLoans = useMemo(
    () => loans.filter((loan) => matchesLoanFilter(loan, filter)),
    [loans, filter],
  );

  const confirmReturn = (loan: Loan) => {
    Alert.alert('İade al', `"${loan.bookTitle}" kitabı ${loan.studentName} adlı öğrenciden alınsın mı?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'İade Al',
        onPress: () => {
          returnBook(loan.id).catch((err: unknown) =>
            Alert.alert('İade alınamadı', getErrorMessage(err)),
          );
        },
      },
    ]);
  };

  if (isLoading) {
    return <LoadingView message="Ödünç kayıtları yükleniyor..." />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.chips}>
        {FILTERS.map((item) => {
          const selected = item.key === filter;
          // Sekme üzerinde o filtredeki kayıt sayısını da gösteriyoruz
          const count = loans.filter((loan) => matchesLoanFilter(loan, item.key)).length;
          return (
            <Pressable
              key={item.key}
              onPress={() => setFilter(item.key)}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                {item.label} ({count})
              </Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={filteredLoans}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <LoanCard
            loan={item}
            onReturn={item.returnedAt === null ? () => confirmReturn(item) : undefined}
          />
        )}
        ListEmptyComponent={<EmptyState message={error ?? EMPTY_MESSAGES[filter]} />}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  chips: { flexDirection: 'row', flexWrap: 'wrap', padding: SPACING.md, paddingBottom: SPACING.sm },
  chip: {
    paddingVertical: SPACING.sm - SPACING.xs,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.primary,
    marginRight: SPACING.sm,
    marginBottom: SPACING.xs,
    backgroundColor: COLORS.surface,
  },
  chipSelected: { backgroundColor: COLORS.primary },
  chipText: { fontSize: FONT_SIZES.sm, color: COLORS.primary, fontWeight: '600' },
  chipTextSelected: { color: COLORS.white },
  list: { paddingHorizontal: SPACING.md, paddingBottom: SPACING.lg },
});
