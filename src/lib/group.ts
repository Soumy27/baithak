// Sample self-help group used for the prototype. Every figure adds up:
// fund = savings (22,000) + interest earned (1,260) = 23,260
// lent out = 7,000, so cash in hand + bank = 16,260.

export type MemberId =
  | 'sunita' | 'rekha' | 'meena' | 'geeta' | 'kamla'
  | 'savitri' | 'pushpa' | 'anita' | 'radha' | 'laxmi'

export interface Member {
  id: MemberId
  name: string
  nameHi: string
  /** Name in Bengali and Tamil script (Hindi and Marathi share nameHi). */
  nameBn: string
  nameTa: string
  aliases: string[]
  phone: string
  usualSaving: number
  savings: number
  loan: number
  /** Instalment due at this meeting, if she has a loan. */
  due?: { kist: number; byaaj: number }
}

export interface Group {
  name: string
  nameHi: string
  village: string
  meetingNumber: number
  interestEarned: number
  /** Meetings held in the 11 weeks before today. */
  pastMeetingsHeld: number
  pastWeeks: number
}

export const GROUP: Group = {
  name: 'Jai Maa Durga Mahila Samooh',
  nameHi: 'जय माँ दुर्गा महिला समूह',
  village: 'Rampur, Sitapur, Uttar Pradesh',
  meetingNumber: 87,
  interestEarned: 1260,
  pastMeetingsHeld: 10,
  pastWeeks: 11,
}

export const MEMBERS: Member[] = [
  { id: 'sunita', name: 'Sunita', nameHi: 'सुनीता', nameBn: 'সুনীতা', nameTa: 'சுனிதா', aliases: ['sunita', 'suneeta', 'सुनीता', 'सुनिता', 'সুনীতা', 'সুনিতা', 'சுனிதா', 'சுனீதா'], phone: '98•• ••• 412', usualSaving: 100, savings: 2400, loan: 0 },
  { id: 'rekha', name: 'Rekha', nameHi: 'रेखा', nameBn: 'রেখা', nameTa: 'ரேகா', aliases: ['rekha', 'reka', 'रेखा', 'রেখা', 'ரேகா', 'ரேக்கா'], phone: '94•• ••• 077', usualSaving: 100, savings: 2400, loan: 1500, due: { kist: 500, byaaj: 15 } },
  { id: 'meena', name: 'Meena', nameHi: 'मीना', nameBn: 'মীনা', nameTa: 'மீனா', aliases: ['meena', 'mina', 'मीना', 'मिना', 'মীনা', 'মিনা', 'மீனா', 'மினா'], phone: '70•• ••• 918', usualSaving: 100, savings: 1800, loan: 0 },
  { id: 'geeta', name: 'Geeta', nameHi: 'गीता', nameBn: 'গীতা', nameTa: 'கீதா', aliases: ['geeta', 'gita', 'गीता', 'গীতা', 'গিতা', 'கீதா', 'கிதா'], phone: '99•• ••• 230', usualSaving: 100, savings: 2400, loan: 0 },
  { id: 'kamla', name: 'Kamla', nameHi: 'कमला', nameBn: 'কমলা', nameTa: 'கமலா', aliases: ['kamla', 'kamala', 'कमला', 'কমলা', 'கமலா'], phone: '81•• ••• 654', usualSaving: 100, savings: 2200, loan: 3000, due: { kist: 500, byaaj: 30 } },
  { id: 'savitri', name: 'Savitri', nameHi: 'सावित्री', nameBn: 'সাবিত্রী', nameTa: 'சாவித்திரி', aliases: ['savitri', 'saviti', 'सावित्री', 'सावित्रि', 'সাবিত্রী', 'সাবিত্রি', 'சாவித்திரி', 'சாவித்ரி'], phone: '96•• ••• 301', usualSaving: 100, savings: 2400, loan: 0 },
  { id: 'pushpa', name: 'Pushpa', nameHi: 'पुष्पा', nameBn: 'পুষ্পা', nameTa: 'புஷ்பா', aliases: ['pushpa', 'puspa', 'पुष्पा', 'পুষ্পা', 'পুস্পা', 'புஷ்பா', 'புஸ்பா'], phone: '78•• ••• 845', usualSaving: 100, savings: 1600, loan: 2500, due: { kist: 500, byaaj: 25 } },
  { id: 'anita', name: 'Anita', nameHi: 'अनीता', nameBn: 'অনিতা', nameTa: 'அனிதா', aliases: ['anita', 'aneeta', 'अनीता', 'अनिता', 'অনিতা', 'অনীতা', 'அனிதா'], phone: '90•• ••• 127', usualSaving: 100, savings: 2400, loan: 0 },
  { id: 'radha', name: 'Radha', nameHi: 'राधा', nameBn: 'রাধা', nameTa: 'ராதா', aliases: ['radha', 'raadha', 'राधा', 'রাধা', 'ராதா'], phone: '88•• ••• 560', usualSaving: 100, savings: 2000, loan: 0 },
  { id: 'laxmi', name: 'Laxmi', nameHi: 'लक्ष्मी', nameBn: 'লক্ষ্মী', nameTa: 'லட்சுமி', aliases: ['laxmi', 'lakshmi', 'laxmee', 'लक्ष्मी', 'लक्ष्मि', 'लछमी', 'লক্ষ্মী', 'লক্ষী', 'லட்சுமி', 'லக்ஷ்மி', 'இலட்சுமி'], phone: '97•• ••• 089', usualSaving: 100, savings: 2400, loan: 0 },
]

export { SAMPLES } from './i18n'
