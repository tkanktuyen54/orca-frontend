import type { BrnCalendarI18n } from '@spartan-ng/brain/calendar';

const pad = (value: number) => String(value).padStart(2, '0');
const weekdays = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];

export const HLM_CALENDAR_VI_I18N: Partial<BrnCalendarI18n> = {
  formatWeekdayName: (index) => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][index],
  formatHeader: (month, year) => `Tháng ${pad(month + 1)}/${year}`,
  formatMonth: (month) => `Tháng ${month + 1}`,
  formatYear: (year) => String(year),
  months: () =>
    Array.from({ length: 12 }, (_, month) => `Tháng ${month + 1}`) as ReturnType<
      BrnCalendarI18n['months']
    >,
  labelPrevious: () => 'Tháng trước',
  labelNext: () => 'Tháng sau',
  labelWeekday: (index) => weekdays[index],
  firstDayOfWeek: () => 1,
};
