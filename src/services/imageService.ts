import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export type ImageSource = 'camera' | 'library';

// İzin verilmediğinde fırlatılan özel hata.
// canAskAgain=false ise kullanıcı izni kalıcı reddetmiştir; sadece telefon ayarlarından açılabilir.
export class PermissionDeniedError extends Error {
  canAskAgain: boolean;

  constructor(message: string, canAskAgain: boolean) {
    super(message);
    this.canAskAgain = canAskAgain;
  }
}

const COVER_WIDTH = 300; // kapak fotoğrafını bu genişliğe küçültüyoruz

// İzin ister. Verilmezse PermissionDeniedError fırlatır.
async function ensurePermission(source: ImageSource): Promise<void> {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!permission.granted) {
    const what = source === 'camera' ? 'Kamera' : 'Galeri';
    throw new PermissionDeniedError(
      `${what} izni verilmedi. Kapak fotoğrafı eklemek için izin gerekiyor.`,
      permission.canAskAgain,
    );
  }
}

// Kamera veya galeriden fotoğraf alır, küçültüp "data:image/jpeg;base64,..." metnine çevirir.
// Kullanıcı vazgeçerse null döner.
export async function pickCoverImage(source: ImageSource): Promise<string | null> {
  await ensurePermission(source);

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true, // kullanıcı fotoğrafı kırpabilir
    aspect: [2, 3], // kitap kapağı oranı
    quality: 1,
  };

  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);

  if (result.canceled) return null;

  // Telefon fotoğrafı birkaç MB olabilir. Firestore belgesi en fazla 1 MB olabildiği için
  // fotoğrafı küçültüp sıkıştırıyoruz (yaklaşık 20-40 KB).
  const context = ImageManipulator.manipulate(result.assets[0].uri);
  context.resize({ width: COVER_WIDTH });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ compress: 0.5, format: SaveFormat.JPEG, base64: true });

  if (!saved.base64) throw new Error('Fotoğraf işlenemedi.');
  return `data:image/jpeg;base64,${saved.base64}`;
}
