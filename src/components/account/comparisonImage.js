const font = "Manrope, system-ui, sans-serif";

function wrapText(context, value, width) {
  const lines = [];
  for (const paragraph of String(value).split(/\r?\n/)) {
    let line = "";
    for (const word of paragraph.split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word;
      if (context.measureText(candidate).width <= width) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      for (const character of word) {
        if (line && context.measureText(line + character).width > width) {
          lines.push(line);
          line = "";
        }
        line += character;
      }
    }
    lines.push(line);
  }
  return lines;
}

function loadLogo(url) {
  if (!url) return Promise.resolve(null);

  return new Promise((resolve) => {
    const logo = new Image();
    const finish = (result) => {
      clearTimeout(timeout);
      logo.onload = null;
      logo.onerror = null;
      resolve(result);
    };
    const timeout = setTimeout(() => finish(null), 4000);
    logo.crossOrigin = "anonymous";
    logo.onload = () => finish(logo.naturalWidth && logo.naturalHeight ? logo : null);
    logo.onerror = () => finish(null);
    logo.src = url;
  });
}

export async function downloadComparisonImage(headers, rows) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("El navegador no pudo generar la imagen.");

  const logos = await Promise.all(headers.map(({ logo }) => loadLogo(logo)));
  const widths = [152, ...headers.map(() => 258)];
  const width = widths.reduce((sum, columnWidth) => sum + columnWidth, 0);
  const titleHeight = 68;
  const lineHeight = 23;
  const padding = 16;
  const logoHeight = 44;
  const logoSpace = logos.some(Boolean) ? logoHeight + 8 : 0;
  const table = [["Producto", ...headers.map(({ title }) => title)], ...rows].map((row, index) => {
    const cells = row.map((value, column) => {
      context.font = `${index === 0 || column === 0 ? 800 : 500} 16px ${font}`;
      return wrapText(context, value, widths[column] - padding * 2);
    });
    const height = Math.max(...cells.map((lines) => lines.length)) * lineHeight + padding * 2 + (index === 0 ? logoSpace : 0);
    return { cells, height };
  });
  const height = titleHeight + table.reduce((sum, row) => sum + row.height, 0);
  const scale = height > 2048 ? 1 : 2;
  canvas.width = width * scale;
  canvas.height = height * scale;
  context.scale(scale, scale);

  const gradient = context.createLinearGradient(0, 0, width, titleHeight);
  gradient.addColorStop(0, "#0a304b");
  gradient.addColorStop(1, "#07567f");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, titleHeight);
  context.fillStyle = "#fff";
  context.font = `800 24px ${font}`;
  context.textBaseline = "middle";
  context.fillText("Comparación de productos", padding, titleHeight / 2);

  let y = titleHeight;
  table.forEach(({ cells, height: rowHeight }, index) => {
    let x = 0;
    cells.forEach((lines, column) => {
      context.fillStyle = index === 0 ? "#e6f4ff" : column === 0 ? "#f5faff" : "#fff";
      context.fillRect(x, y, widths[column], rowHeight);
      context.strokeStyle = "#d7e5f1";
      context.strokeRect(x + 0.5, y + 0.5, widths[column] - 1, rowHeight - 1);
      const logo = index === 0 && logos[column - 1];
      if (logo) {
        const ratio = Math.min(112 / logo.naturalWidth, logoHeight / logo.naturalHeight);
        context.drawImage(logo, x + padding, y + padding, logo.naturalWidth * ratio, logo.naturalHeight * ratio);
      }
      context.fillStyle = "#08385f";
      context.font = `${index === 0 || column === 0 ? 800 : 500} 16px ${font}`;
      lines.forEach((line, lineIndex) => {
        const textOffset = index === 0 && column > 0 ? logoSpace : 0;
        context.fillText(line, x + padding, y + padding + textOffset + (lineIndex + 0.5) * lineHeight);
      });
      x += widths[column];
    });
    y += rowHeight;
  });

  const file = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!file) throw new Error("No se pudo crear la imagen.");
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "comparacion-productos.png";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
