// Public, read-only endpoints. The server must return ONLY public project fields.
// Never put Google or GitHub credentials here.
export const groups = ['A', 'B', 'C', 'D', 'E'];
export const classPractice = {
  enabled: import.meta.env.VITE_CLASS_PRACTICE === '1',
  endpoint: import.meta.env.VITE_CLASS_PRACTICE_ENDPOINT || '',
  formUrl: import.meta.env.VITE_CLASS_PRACTICE_FORM_URL || '',
};
export const groupEndpoints = {
  A: '', B: '', C: '', D: '', E: '',
};

export const course = { term: '115-1', name: 'Programming for Data Science', chineseName: '資料科學程式設計' };
