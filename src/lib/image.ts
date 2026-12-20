/** Rimpicciolisce una foto scelta dal dispositivo e la restituisce come data URL. */
export function shrinkFile(file: File, max = 1400): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossibile leggere il file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Immagine non valida'));
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * k);
        canvas.height = Math.round(img.height * k);
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(file.type === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Toglie uno sfondo uniforme partendo dai bordi (flood fill).
 * Funziona bene con sfondi tutti dello stesso colore; con ombre o
 * sfondi disordinati può mangiare pezzi dell'opera.
 */
export function removeBackground(url: string, tolerance = 60): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    // le foto su Supabase stanno su un altro indirizzo: serve per poterle modificare nel canvas
    img.crossOrigin = 'anonymous';
    img.onerror = () => reject(new Error('Immagine non valida'));
    img.onload = () => {
      const k = Math.min(1, 1400 / Math.max(img.width, img.height));
      const w = Math.round(img.width * k);
      const h = Math.round(img.height * k);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h);
      const px = data.data;

      let r = 0, g = 0, b = 0;
      [0, w - 1, (h - 1) * w, h * w - 1].forEach((i) => {
        r += px[i * 4] / 4;
        g += px[i * 4 + 1] / 4;
        b += px[i * 4 + 2] / 4;
      });
      const limit = tolerance * tolerance;
      const matches = (i: number) => {
        const dr = px[i * 4] - r, dg = px[i * 4 + 1] - g, db = px[i * 4 + 2] - b;
        return dr * dr + dg * dg + db * db < limit;
      };

      const seen = new Uint8Array(w * h);
      const stack: number[] = [];
      for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
      for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
      while (stack.length) {
        const i = stack.pop()!;
        if (seen[i] || !matches(i)) continue;
        seen[i] = 1;
        px[i * 4 + 3] = 0;
        const x = i % w;
        if (x > 0) stack.push(i - 1);
        if (x < w - 1) stack.push(i + 1);
        if (i >= w) stack.push(i - w);
        if (i < w * h - w) stack.push(i + w);
      }
      ctx.putImageData(data, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.src = url;
  });
}

/** Trasforma un data URL in un file da caricare. */
export async function dataUrlToBlob(url: string): Promise<Blob> {
  return (await fetch(url)).blob();
}
