export async function readProductSpreadsheet(file) {
  const { read, utils } = await import("xlsx");
  const workbook = read(await file.arrayBuffer(), { sheets: 0, dense: true });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  return sheet ? utils.sheet_to_csv(sheet, { blankrows: false, rawNumbers: true }) : "";
}
