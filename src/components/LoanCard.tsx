import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Loan } from '../types';
import CustomButton from './CustomButton';
import { daysUntil, formatDate } from '../utils/date';
import { COLORS, FONT_SIZES, RADIUS, SPACING } from '../constants/theme';

interface LoanCardProps {
  loan: Loan;
  onReturn?: () => void; // verilmezse "İade Al" butonu gösterilmez
}

// Ödünç kaydının durumuna göre rozet yazısı ve rengi
function getStatus(loan: Loan): { text: string; color: string } {
  if (loan.returnedAt !== null) {
    return { text: `İade: ${formatDate(loan.returnedAt)}`, color: COLORS.textMuted };
  }
  const days = daysUntil(loan.dueDate);
  if (days < 0) return { text: `${-days} gün gecikti`, color: COLORS.danger };
  if (days === 0) return { text: 'Bugün teslim', color: COLORS.accent };
  return { text: `${days} gün kaldı`, color: COLORS.success };
}

export default function LoanCard({ loan, onReturn }: LoanCardProps) {
  const status = getStatus(loan);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={1}>
          {loan.bookTitle}
        </Text>
        <View style={[styles.badge, { backgroundColor: status.color }]}>
          <Text style={styles.badgeText}>{status.text}</Text>
        </View>
      </View>
      <Text style={styles.detail}>
        {loan.studentName} · {loan.studentNo}
      </Text>
      <Text style={styles.detail}>
        Veriliş: {formatDate(loan.loanDate)} · Son teslim: {formatDate(loan.dueDate)}
      </Text>
      {onReturn && (
        <View style={styles.action}>
          <CustomButton title="İade Al" variant="secondary" onPress={onReturn} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.sm,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginRight: SPACING.sm,
  },
  badge: { paddingVertical: SPACING.xs, paddingHorizontal: SPACING.sm, borderRadius: RADIUS.sm },
  badgeText: { color: COLORS.white, fontSize: FONT_SIZES.xs, fontWeight: '700' },
  detail: { fontSize: FONT_SIZES.sm, color: COLORS.textMuted, marginTop: SPACING.xs },
  action: { marginTop: SPACING.sm },
});
