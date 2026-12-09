import { useStore } from '@/store/useStore';

const store = () => useStore.getState();

beforeEach(() => {
  store().resetAll();
});

describe('the treadmill walk', () => {
  it('adds one part and will not add a second walk', () => {
    store().addWalk();
    store().addWalk();
    expect(store().walk?.parts).toHaveLength(1);
    expect(store().walk?.parts[0]).toMatchObject({ minutes: 10, incline: 0, speedMph: 3 });
  });

  it('keeps the last part and sums by editing', () => {
    store().addWalk();
    const id = store().walk!.parts[0].id;
    store().removeWalkPart(id);
    expect(store().walk?.parts).toHaveLength(1);
    store().updateWalkPart(id, { minutes: 20, incline: 4, speedMph: 3.5 });
    store().addWalkPart();
    expect(store().walk?.parts).toHaveLength(2);
    expect(store().walk?.parts[0].minutes).toBe(20);
  });

  it('snapshots the parts when the clock starts, and keeps the walk when it finishes', () => {
    store().addWalk();
    const id = store().walk!.parts[0].id;
    store().startWalk();
    store().updateWalkPart(id, { minutes: 30 });
    expect(store().activeWalk?.parts[0].minutes).toBe(10);
    expect(store().walk?.parts[0].minutes).toBe(30);
    store().deleteWalk();
    expect(store().walk).not.toBeNull();
    store().finishWalk();
    expect(store().activeWalk).toBeNull();
    expect(store().walkLog).toHaveLength(1);
    expect(store().walkLog[0].parts[0].minutes).toBe(10);
    store().deleteWalk();
    expect(store().walk).toBeNull();
    expect(store().walkLog).toHaveLength(1);
  });
});
