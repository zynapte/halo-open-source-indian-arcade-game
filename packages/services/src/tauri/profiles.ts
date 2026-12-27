import type { Profile, ProfileService, SettingsService } from '@halo/game-sdk';
import { profileCreate, profileDelete, profileList, profileUpdate } from './commands';

/** Profile service backed by Rust; remembers which profile is active. */
export function createProfileService(settings: SettingsService, initial: Profile): ProfileService {
  let active = initial;
  return {
    list: profileList,
    active: () => active,
    async setActive(id) {
      const found = (await profileList()).find((profile) => profile.id === id);
      if (!found) return;
      active = found;
      await settings.set('active_profile_id', id);
    },
    create: profileCreate,
    async update(id, nickname, avatar) {
      const updated = await profileUpdate(id, nickname, avatar);
      if (active.id === id) active = updated;
      return updated;
    },
    async remove(id) {
      await profileDelete(id);
      if (active.id !== id) return;
      const [first] = await profileList();
      if (!first) return;
      active = first;
      await settings.set('active_profile_id', first.id);
    },
  };
}
