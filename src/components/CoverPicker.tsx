import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, StyleSheet, Text, View } from 'react-native';
import CustomButton from './CustomButton';
import { PermissionDeniedError, pickCoverImage, type ImageSource } from '../services/imageService';
import { getErrorMessage } from '../services/errors';
import { COLORS, FONT_SIZES, RADIUS, SPACING } from '../constants/theme';

interface CoverPickerProps {
  coverUri?: string;
  onPicked: (dataUri: string) => void; // fotoğraf seçilince çağrılır
  showPreview?: boolean; // ekranda zaten büyük kapak varsa küçük önizlemeyi gizle
}

// Kapak önizlemesi + "Kamera" ve "Galeri" butonları
export default function CoverPicker({ coverUri, onPicked, showPreview = true }: CoverPickerProps) {
  const [isProcessing, setIsProcessing] = useState(false);

  const handlePick = async (source: ImageSource) => {
    setIsProcessing(true);
    try {
      const dataUri = await pickCoverImage(source);
      if (dataUri) onPicked(dataUri); // null ise kullanıcı vazgeçti
    } catch (error) {
      if (error instanceof PermissionDeniedError && !error.canAskAgain) {
        // Kalıcı reddedildiyse uygulama tekrar soramaz; kullanıcıyı ayarlara yönlendiriyoruz
        Alert.alert('İzin gerekli', `${error.message} Telefon ayarlarından izin verebilirsiniz.`, [
          { text: 'Vazgeç', style: 'cancel' },
          { text: 'Ayarları Aç', onPress: () => Linking.openSettings() },
        ]);
      } else {
        Alert.alert('Fotoğraf alınamadı', getErrorMessage(error));
      }
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <View style={styles.container}>
      {showPreview &&
        (coverUri ? (
          <Image source={{ uri: coverUri }} style={styles.preview} />
        ) : (
          <View style={[styles.preview, styles.placeholder]}>
            <Text style={styles.placeholderText}>Kapak yok</Text>
          </View>
        ))}

      <View style={[styles.actions, !showPreview && styles.actionsFull]}>
        {isProcessing ? (
          <ActivityIndicator color={COLORS.primary} />
        ) : (
          <>
            <CustomButton title="Kamera" variant="secondary" onPress={() => handlePick('camera')} />
            <View style={styles.gap} />
            <CustomButton title="Galeri" variant="secondary" onPress={() => handlePick('library')} />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md },
  preview: { width: 80, height: 120, borderRadius: RADIUS.sm, backgroundColor: COLORS.border },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  placeholderText: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  actions: { flex: 1, marginLeft: SPACING.md, justifyContent: 'center' },
  actionsFull: { marginLeft: 0 },
  gap: { height: SPACING.sm },
});
