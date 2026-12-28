const archiveDateFormat = new Intl.DateTimeFormat("zh-CN", { dateStyle: "long", timeZone: "UTC" });

export function formatArchiveDate(value: string) {
  const dateKey = value.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return value;

  const date = new Date(dateKey);
  return Number.isNaN(date.getTime()) ? value : archiveDateFormat.format(date);
}

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

/**
 * Calendar day in Japan (YYYY-MM-DD) for an archive timestamp such as
 * "2024-08-31 11:01:13 -04:00". Values without a time are returned as they are.
 */
export function getJstDateKey(value: string) {
  const match = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2}) ?([+-]\d{2}:\d{2}|Z)$/.exec(value);
  if (!match) return value.slice(0, 10);

  const time = Date.parse(`${match[1]}T${match[2]}${match[3]}`);
  return Number.isNaN(time) ? match[1] : new Date(time + JST_OFFSET_MS).toISOString().slice(0, 10);
}
