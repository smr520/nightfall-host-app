import { useState } from 'react';
import { BOARD_LIBRARY, type Board } from '../game/boards';
import { boardIntroduction } from '../game/board-reference';
import { ROLES, ROLE_IDS } from '../game/roles';
import { matchesFilter, type Filter } from '../ui/setup/board-filter';
import type { Role } from '../game/types';
import type { SetupDraft } from './useSetupDraft';

/**
 * 开局页的弹层与面板状态：板子库、自定义板子、互换身份、流程设置、开场宣读和桌规收藏。
 * 只保存这些界面的开合、搜索条件和临时编辑内容。
 */
export function useSetupPanels(draft: SetupDraft, editingProfile: boolean) {
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryPreview, setLibraryPreview] = useState<Board | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [boardSearch, setBoardSearch] = useState('');
  const [builderOpen, setBuilderOpen] = useState(false);
  const [builderRoles, setBuilderRoles] = useState<Partial<Record<Role, number>>>({ wolf: 4, villager: 4, seer: 1, witch: 1, hunter: 1, idiot: 1 });
  const [builderName, setBuilderName] = useState('自定义板子');
  const [builderError, setBuilderError] = useState('');
  const [roleSeat, setRoleSeat] = useState<number | null>(null);
  const [flowOpen, setFlowOpen] = useState(false);
  const [openingOpen, setOpeningOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(editingProfile);
  const [favoriteName, setFavoriteName] = useState<string | null>(null);
  const [favoriteError, setFavoriteError] = useState('');
  const [savedFavorite, setSavedFavorite] = useState('');

  const visibleBoards = BOARD_LIBRARY.filter(item => {
    const query = boardSearch.trim().toLocaleLowerCase();
    const matchesSearch = !query || [item.name, item.subtitle, boardIntroduction(item).overview, ...ROLE_IDS.filter(role => (item.roles[role] ?? 0) > 0).map(role => ROLES[role].name)]
      .join(' ').toLocaleLowerCase().includes(query);
    return matchesFilter(item, filter) && matchesSearch;
  });

  const openLibrary = (preview: Board | null = null) => { setLibraryPreview(preview); setLibraryOpen(true); };
  const closeLibrary = () => { setLibraryOpen(false); setLibraryPreview(null); };
  /** 互换身份：点选另一座位后完成交换并关闭弹层。 */
  const swapRoles = (otherSeat: number) => {
    if (roleSeat === null) return;
    draft.swapRoles(roleSeat, otherSeat);
    setRoleSeat(null);
  };

  return {
    libraryOpen, libraryPreview, filter, boardSearch, visibleBoards, openLibrary, closeLibrary,
    setLibraryOpen, setLibraryPreview, setFilter, setBoardSearch,
    builderOpen, builderRoles, builderName, builderError, setBuilderOpen, setBuilderRoles, setBuilderName, setBuilderError,
    roleSeat, setRoleSeat, swapRoles,
    flowOpen, setFlowOpen, openingOpen, setOpeningOpen, detailsOpen, setDetailsOpen,
    favoriteName, favoriteError, savedFavorite, setFavoriteName, setFavoriteError, setSavedFavorite,
  };
}