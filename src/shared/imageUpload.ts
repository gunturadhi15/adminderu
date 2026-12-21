import { STORAGE_BUCKETS, getSupabaseClient } from './supabase';

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memuat berkas gambar.'));
    img.src = src;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Mengompres gambar di browser agar ukurannya tidak melebihi batas target (~500 KB).
 */
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const BUCKET_MAX_BYTES = 600 * 1024;

export async function compressImageToBlob(
  file: File,
  maxBytes = 500 * 1024,
): Promise<{ blob: Blob; dataUrl: string }> {
  if (
    file.type &&
    (!file.type.startsWith('image/') || file.type === 'image/svg+xml')
  ) {
    throw new Error('Berkas harus berupa gambar (JPG, PNG, atau WebP).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas foto.'));
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.readAsDataURL(file);
  });

  const img = await loadImageElement(rawDataUrl);
  const maxSides = [1080, 800, 640, 480];
  const qualities = [0.84, 0.72, 0.6, 0.48];

  let lastResult: { blob: Blob; dataUrl: string } | null = null;

  for (const maxSide of maxSides) {
    const ratio = Math.min(1, maxSide / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * ratio));
    const height = Math.max(1, Math.round(img.height * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.drawImage(img, 0, 0, width, height);

    for (const quality of qualities) {
      const blob = await canvasToBlob(canvas, 'image/jpeg', quality);
      if (!blob) continue;
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      lastResult = { blob, dataUrl };
      if (blob.size <= maxBytes) {
        return lastResult;
      }
    }
  }

  const result = lastResult ?? { blob: file, dataUrl: rawDataUrl };
  if (result.blob.size > BUCKET_MAX_BYTES) {
    throw new Error(
      'Ukuran foto masih melebihi 600 KB setelah kompresi. Gunakan foto beresolusi lebih kecil.',
    );
  }
  if (result.blob.type && !ALLOWED_IMAGE_MIMES.has(result.blob.type)) {
    throw new Error('Format foto harus JPG, PNG, atau WebP.');
  }
  return result;
}

export async function uploadProductImageToSupabase(
  file: File,
  folder: 'products' | 'banners' = 'products',
): Promise<{ publicUrl: string; compressedBytes: number }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase belum dikonfigurasi di file .env.');
  }

  const { blob } = await compressImageToBlob(file, 500 * 1024);
  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-').replace(/\.[^.]+$/, '');
  const path = `${folder}/${Date.now()}-${cleanName || 'foto'}.jpg`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKETS.PRODUCT_IMAGES)
    .upload(path, blob, {
      contentType: 'image/jpeg',
      upsert: false,
    });

  if (error) {
    throw new Error(`Gagal mengunggah foto ke bucket product-images: ${error.message}`);
  }

  const { data } = supabase.storage
    .from(STORAGE_BUCKETS.PRODUCT_IMAGES)
    .getPublicUrl(path);

  return {
    publicUrl: data.publicUrl,
    compressedBytes: blob.size,
  };
}
