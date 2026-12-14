import { useStore } from '@/store/useStore';
import { saveToDropbox } from '@/ui/useDropboxBackup';

const mockUpload = jest.fn();
jest.mock('@/lib/dropbox', () => ({
  ...jest.requireActual('@/lib/dropbox'),
  uploadToDropbox: (text: string) => mockUpload(text),
}));

beforeEach(() => {
  useStore.getState().resetAll();
  mockUpload.mockReset().mockResolvedValue('ok');
});

it('never replaces the saved backup with an empty one', async () => {
  // A new phone, connected before anything is imported, or an app just erased.
  expect(await saveToDropbox()).toBe('empty');
  expect(mockUpload).not.toHaveBeenCalled();
});

it.each<[string, () => void]>([
  ['a plan', () => useStore.getState().createPlan('monday')],
  ['a walk', () => useStore.getState().addWalk()],
])('saves as soon as there is %s', async (_what, add) => {
  add();
  expect(await saveToDropbox()).toBe('ok');
  expect(mockUpload).toHaveBeenCalledTimes(1);
});
