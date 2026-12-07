const archiveDateFormat = new Intl.DateTimeFormat("zh-CN", { dateStyle: "long", timeZone: "UTC" });

export function formatArchiveDate(value: string) {
  const dateKey = value.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return value;

  const date = new Date(dateKey);
  return Number.isNaN(date.getTime()) ? value : archiveDateFormat.format(date);
}
