import type { jsPDF } from 'jspdf';

export const shopPhotoTypes = 'image/jpeg,image/png,image/webp';

export function selectLocalPhotos(files: FileList | null, limit: number) {
  if (!files) return [];
  const photos = Array.from(files);
  if (photos.length > limit) throw new Error(`Elige hasta ${limit} fotos.`);
  if (photos.some((file) => !shopPhotoTypes.split(',').includes(file.type) || file.size > 5 * 1024 * 1024)) {
    throw new Error('Usa fotos JPG, PNG o WebP de hasta 5 MB.');
  }
  return photos;
}

export async function addAlbumPhoto(doc: jsPDF, file: File, margin: number, top: number, height: number) {
  const photo = await createImageBitmap(file, { resizeWidth: 1280, resizeQuality: 'high' });
  try {
    const canvas = document.createElement('canvas');
    canvas.width = photo.width;
    canvas.height = photo.height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No se pudo leer la foto.');
    context.fillStyle = '#fff';
    context.fillRect(0,0,canvas.width,canvas.height);
    context.drawImage(photo,0,0);
    const pageWidth = doc.internal.pageSize.getWidth();
    const ratio = Math.min((pageWidth-margin*2)/photo.width,height/photo.height);
    const width = photo.width*ratio;
    const pictureHeight = photo.height*ratio;
    doc.addImage(canvas.toDataURL('image/jpeg',.9),'JPEG',(pageWidth-width)/2,top,width,pictureHeight);
  } finally { photo.close(); }
}
