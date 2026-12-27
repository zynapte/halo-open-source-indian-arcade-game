import type { Profile, ProfileService } from '@halo/game-sdk';

let activeProfile = $state<Profile>({
  id: '',
  nickname: '',
  avatar: 'av-01',
  createdAt: 0,
});

let profileList = $state<Profile[]>([]);
let serviceRef: ProfileService | null = null;
const listeners = new Set<() => void>();

export const appProfile = {
  get current(): Profile {
    return activeProfile;
  },
  get list(): Profile[] {
    return profileList;
  },
  subscribe(cb: () => void): () => void {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },
  async init(service: ProfileService): Promise<void> {
    serviceRef = service;
    activeProfile = service.active();
    profileList = await service.list();
    listeners.forEach((cb) => cb());
  },
  async refresh(): Promise<void> {
    if (!serviceRef) return;
    profileList = await serviceRef.list();
    activeProfile = serviceRef.active();
    listeners.forEach((cb) => cb());
  },
  async setActive(id: string): Promise<void> {
    if (!serviceRef) return;
    await serviceRef.setActive(id);
    await this.refresh();
  },
  async create(nickname: string, avatar: string): Promise<Profile> {
    if (!serviceRef) throw new Error('Service not ready');
    const p = await serviceRef.create(nickname, avatar);
    await this.refresh();
    return p;
  },
  async update(id: string, nickname: string, avatar: string): Promise<Profile> {
    if (!serviceRef) throw new Error('Service not ready');
    const p = await serviceRef.update(id, nickname, avatar);
    await this.refresh();
    return p;
  },
  async remove(id: string): Promise<void> {
    if (!serviceRef) throw new Error('Service not ready');
    await serviceRef.remove(id);
    await this.refresh();
  },
};
