/**
 * 日期处理工具
 */

/**
 * 格式化日期
 */
export function formatDate(date: Date, format: string = 'YYYY-MM-DD'): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');

  return format
    .replace('YYYY', String(year))
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds);
}

/**
 * 解析日期字符串
 */
export function parseDate(dateString: string): Date {
  return new Date(dateString);
}

/**
 * 计算孕周
 * @param dueDate 预产期
 * @returns { week: 孕周, day: 第几天 }
 */
export function calculatePregnancyWeek(dueDate: Date): { week: number; day: number } {
  const now = new Date();
  const dueDateTimestamp = dueDate.getTime();
  const nowTimestamp = now.getTime();

  // 预产期是280天（40周），倒推计算孕周
  const totalDays = 280;
  const daysToGo = Math.floor((dueDateTimestamp - nowTimestamp) / (1000 * 60 * 60 * 24));
  const daysPregnant = totalDays - daysToGo;

  const week = Math.floor(daysPregnant / 7);
  const day = daysPregnant % 7;

  return { week, day };
}

/**
 * 计算两个日期之间的天数差
 */
export function daysBetween(date1: Date, date2: Date): number {
  const timestamp1 = date1.getTime();
  const timestamp2 = date2.getTime();
  const diff = Math.abs(timestamp2 - timestamp1);
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

/**
 * 获取今天的开始时间
 */
export function getStartOfDay(date: Date = new Date()): Date {
  const newDate = new Date(date);
  newDate.setHours(0, 0, 0, 0);
  return newDate;
}

/**
 * 获取今天的结束时间
 */
export function getEndOfDay(date: Date = new Date()): Date {
  const newDate = new Date(date);
  newDate.setHours(23, 59, 59, 999);
  return newDate;
}

/**
 * 获取本周的开始时间（周一）
 */
export function getStartOfWeek(date: Date = new Date()): Date {
  const newDate = new Date(date);
  const day = newDate.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  newDate.setDate(newDate.getDate() + diff);
  return getStartOfDay(newDate);
}

/**
 * 获取本周的结束时间（周日）
 */
export function getEndOfWeek(date: Date = new Date()): Date {
  const newDate = new Date(date);
  const day = newDate.getDay();
  const diff = day === 0 ? 0 : 7 - day;
  newDate.setDate(newDate.getDate() + diff);
  return getEndOfDay(newDate);
}

/**
 * 获取本月的开始时间
 */
export function getStartOfMonth(date: Date = new Date()): Date {
  const newDate = new Date(date);
  newDate.setDate(1);
  return getStartOfDay(newDate);
}

/**
 * 获取本月的结束时间
 */
export function getEndOfMonth(date: Date = new Date()): Date {
  const newDate = new Date(date);
  newDate.setMonth(newDate.getMonth() + 1);
  newDate.setDate(0);
  return getEndOfDay(newDate);
}

/**
 * 判断是否是今天
 */
export function isToday(date: Date): boolean {
  const today = new Date();
  return date.getFullYear() === today.getFullYear() &&
         date.getMonth() === today.getMonth() &&
         date.getDate() === today.getDate();
}

/**
 * 格式化相对时间
 */
export function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) {
    return '刚刚';
  } else if (minutes < 60) {
    return `${minutes}分钟前`;
  } else if (hours < 24) {
    return `${hours}小时前`;
  } else if (days < 7) {
    return `${days}天前`;
  } else {
    return formatDate(date, 'YYYY-MM-DD');
  }
}
