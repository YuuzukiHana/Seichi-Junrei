import * as React from 'react';
import type { Season } from '@/types/travel';
import { useTravelStore } from '@/store/useTravelStore';
import { tripYearLabel } from '@/utils/tripDates';

export type ToolboxModalId =
  | 'outframe-studio'
  | 'quick-ride'
  | 'rail-timetable'
  | 'rail-pass'
  | 'weather-planb'
  | 'survival'
  | 'camera-lens'
  | 'photo-collage'
  | 'journal'
  | 'golden-hour'
  | 'cinema'
  | 'ocean-campus'
  | 'music-pilgrimage'
  | 'gourmet'
  | 'onsen'
  | 'sweets'
  | 'festivals'
  | 'ledger'
  | 'packing'
  | 'quiz';

export interface ToolboxItemMeta {
  id: ToolboxModalId;
  icon: string;
  title: string;
  subtitle: string;
  badge?: string;
}

export interface ToolboxGroupMeta {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  items: readonly ToolboxItemMeta[];
}

export const TOOLBOX_GROUPS: readonly ToolboxGroupMeta[] = [
  {
    id: 'transit-ops',
    eyebrow: '01 · TRANSIT & CONTINGENCY',
    title: '交通打车与应急',
    description: '快捷叫车、社交分享、靠窗铁道、JR Pass 精算与暴雪/台风 Plan B',
    items: [
      {
        id: 'quick-ride',
        icon: '🚕',
        title: '快捷打车 & 8平台分享',
        subtitle: 'Uber / GO / Google 路线一键起止 + 微信/QQ/小红书/B站/X/Ins/YouTube',
        badge: '高频',
      },
      {
        id: 'rail-timetable',
        icon: '🚃',
        title: '铁道靠窗坐席 & 防滞留',
        subtitle: '33 条核心铁道海景/雪景侧推荐与末班车预警，精准跳转日程',
      },
      {
        id: 'rail-pass',
        icon: '🎫',
        title: 'JR Pass 周游券动态精算',
        subtitle: '全国 21 日券 vs 区域组合券 vs 单买实时比价',
      },
      {
        id: 'weather-planb',
        icon: '🌨️',
        title: '暴雪・台风 Plan B 切换器',
        subtitle: '五能线/稚内/宇治/瀬戸内运休时的室内与改线备用方案',
      },
      {
        id: 'survival',
        icon: '🧳',
        title: '离线通行・换票与寄存柜',
        subtitle: 'JR 窗口领票步骤、IC 卡攻略、大件行李投币柜与紧急电话',
      },
    ],
  },
  {
    id: 'photo-memory',
    eyebrow: '02 · CAMERA, LIGHT & JOURNAL',
    title: '摄影观海与手账',
    description: '圣地贴图出框画、取景机位、本地拼图、60 天图文日记、蓝调时刻与 35mm 回忆放映',
    items: [
      {
        id: 'outframe-studio',
        icon: '🖼️',
        title: '圣地巡礼贴图出框画工坊',
        subtitle: '89 个分类，共 2,748 张透明贴图 · 关联作品置顶与跨番搜索 · 4 层前后遮挡 · 8 套调色预设与高清导出',
        badge: '新功能',
      },
      {
        id: 'camera-lens',
        icon: '📷',
        title: '24 处圣地黄金机位取景器',
        subtitle: '焦段、站位、仰角与顺逆光参考，对齐原作分镜',
        badge: '巡礼',
      },
      {
        id: 'photo-collage',
        icon: '🖼️',
        title: '实拍对比拼图工坊',
        subtitle: '本地离线拼合动画构图对照与明信片边框，零上传',
      },
      {
        id: 'journal',
        icon: '📓',
        title: '60 天图文游记日记本',
        subtitle: '按冬夏每日归档文字、情绪与本地照片，支持完整导出',
      },
      {
        id: 'golden-hour',
        icon: '🌅',
        title: '日出日落・蓝调与潮汐罗盘',
        subtitle: '父母滨退潮镜面、函馆山蓝调与海边车站黄金光线窗',
      },
      {
        id: 'cinema',
        icon: '🎞️',
        title: '35mm 巡礼回忆放映机',
        subtitle: '串联已收集朱印与七大区域海报，生成胶片旅行回放',
      },
    ],
  },
  {
    id: 'sea-campus-taste',
    eyebrow: '03 · FOUR SEAS, CAMPUS & TASTE',
    title: '看海・名校・美食・私汤',
    description: '太平洋/日本海/瀬戸内海/鄂霍次克海、京都大学与名物美食私汤全览',
    items: [
      {
        id: 'ocean-campus',
        icon: '🌊',
        title: '日本四海看海 & 名校水族馆',
        subtitle: '四海精选海岸、京都大学/东大/北大、海游馆与18座灯塔',
        badge: '必看',
      },
      {
        id: 'music-pilgrimage',
        icon: '🎧',
        title: '神椿・夜鹿・可惜夜 音乐圣地专馆',
        subtitle: '花谱/理芽/ヰ世界情緒/明透/存流・雨晴/常滑/下滩/猿岛/台场 动线与歌单',
        badge: '新增',
      },
      {
        id: 'gourmet',
        icon: '🦀',
        title: '18 家名物美食巡礼指南',
        subtitle: '蟹道乐、蓬莱轩鳗鱼三吃、仙台牛舌、札幌汤咖喱与函馆早市',
      },
      {
        id: 'onsen',
        icon: '♨️',
        title: '12 家私汤温泉 5 维对比',
        subtitle: '贷切风吕预约周期、泉质、雪景/海景私汤与入浴指南',
      },
      {
        id: 'sweets',
        icon: '🍨',
        title: '甜品・芭菲・咖啡巡礼雷达',
        subtitle: '宇治抹茶、长崎牛奶冰、函馆芝士与札幌收尾芭菲',
      },
      {
        id: 'festivals',
        icon: '✨',
        title: '89 作品星座 & 节庆日历',
        subtitle: '对照雪祭、花火和花期资料，按当届公告校准行程日期',
      },
    ],
  },
  {
    id: 'budget-pack-fun',
    eyebrow: '04 · LEDGER, PACKING & QUIZ',
    title: '记账・打包与解闷',
    description: '随手记账对标白皮书、双季打包天气雷达与候车 60 题巡礼问答',
    items: [
      {
        id: 'ledger',
        icon: '💴',
        title: '行中随手记账 & 预算对账',
        subtitle: 'JPY/CNY 实时换算，自动对照当季白皮书总预算与分项进度',
      },
      {
        id: 'packing',
        icon: '🎒',
        title: '双季打包清单 & 明信片工坊',
        subtitle: '北海道防滑抗寒 / 盛夏防晒梅雨清单 + 巡礼明信片生成',
      },
      {
        id: 'quiz',
        icon: '🎲',
        title: '60 题动漫圣地巡礼冷知识',
        subtitle: '新干线与海边列车候车解闷，覆盖 83 部收录作品彩蛋',
      },
    ],
  },
];

export const TOOLBOX_COUNT = TOOLBOX_GROUPS.reduce(
  (count, group) => count + group.items.length,
  0,
);

export interface ToolboxDrawerProps {
  open: boolean;
  season: Season;
  activeTool: ToolboxModalId | null;
  onClose: () => void;
  onSelectTool: (tool: ToolboxModalId) => void;
  onOpenCommandPalette: () => void;
}

export function ToolboxDrawer({
  open,
  season,
  activeTool,
  onClose,
  onSelectTool,
  onOpenCommandPalette,
}: ToolboxDrawerProps) {
  const start = useTravelStore((state) => state.tripStartDates[season]);
  const [filterText, setFilterText] = React.useState('');
  const [activeGroup, setActiveGroup] = React.useState<string>('all');
  const closeBtnRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const normalizedQuery = filterText.trim().toLowerCase();

  const visibleGroups = React.useMemo(() => {
    return TOOLBOX_GROUPS.filter(
      (group) => activeGroup === 'all' || group.id === activeGroup,
    )
      .map((group) => ({
        ...group,
        items: normalizedQuery
          ? group.items.filter((item) =>
              `${item.title} ${item.subtitle} ${group.title}`
                .toLowerCase()
                .includes(normalizedQuery),
            )
          : group.items,
      }))
      .filter((group) => group.items.length > 0);
  }, [activeGroup, normalizedQuery]);

  if (!open) return null;

  return (
    <div
      className="sj-toolbox-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside
        className="sj-toolbox-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="巡礼百宝箱工具总览"
      >
        <header className="sj-toolbox-head">
          <div>
            <span className="sj-toolbox-eyebrow">
              SEICHI TOOLBOX · {tripYearLabel(start)} {season === 'winter' ? '冬季篇' : '夏季篇'} · {TOOLBOX_COUNT} 项工具按需加载
            </span>
            <h2>巡礼百宝箱</h2>
          </div>
          <div className="sj-toolbox-head-actions">
            <button
              type="button"
              className="sj-btn sj-btn--subtle"
              onClick={() => {
                onClose();
                onOpenCommandPalette();
              }}
            >
              ⌘K 全局速查
            </button>
            <button
              ref={closeBtnRef}
              type="button"
              className="sj-icon-btn"
              aria-label="关闭百宝箱"
              onClick={onClose}
            >
              ✕
            </button>
          </div>
        </header>

        <div className="sj-toolbox-controls">
          <input
            type="search"
            className="sj-toolbox-search"
            value={filterText}
            onChange={(event) => setFilterText(event.target.value)}
            placeholder="快速筛选工具（如：打车、看海、私汤、记账、机位、蓝调…）"
            aria-label="筛选百宝箱工具"
          />
          <div className="sj-toolbox-pills" role="tablist" aria-label="工具分组筛选">
            <button
              type="button"
              role="tab"
              aria-selected={activeGroup === 'all'}
              className={`sj-pill ${activeGroup === 'all' ? 'is-active' : ''}`}
              onClick={() => setActiveGroup('all')}
            >
              全部 ({TOOLBOX_COUNT})
            </button>
            {TOOLBOX_GROUPS.map((group) => (
              <button
                key={group.id}
                type="button"
                role="tab"
                aria-selected={activeGroup === group.id}
                className={`sj-pill ${activeGroup === group.id ? 'is-active' : ''}`}
                onClick={() => setActiveGroup(group.id)}
              >
                {group.title}
              </button>
            ))}
          </div>
        </div>

        <div className="sj-toolbox-body">
          {visibleGroups.length === 0 ? (
            <div className="sj-toolbox-empty">
              <p>未找到与“{filterText}”匹配的工具。</p>
              <button
                type="button"
                className="sj-btn sj-btn--subtle"
                onClick={() => {
                  setFilterText('');
                  setActiveGroup('all');
                }}
              >
                重置筛选
              </button>
            </div>
          ) : (
            visibleGroups.map((group) => (
              <section key={group.id} className="sj-toolbox-group">
                <div className="sj-toolbox-group__head">
                  <span className="sj-toolbox-eyebrow">{group.eyebrow}</span>
                  <h3>{group.title}</h3>
                  <p>{group.description}</p>
                </div>
                <div className="sj-toolbox-grid" data-perf-grid="extras">
                  {group.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`sj-tool-card ${activeTool === item.id ? 'is-active' : ''}`}
                      onClick={() => {
                        onSelectTool(item.id);
                      }}
                    >
                      <span className="sj-tool-card__icon" aria-hidden="true">
                        {item.icon}
                      </span>
                      <span className="sj-tool-card__copy">
                        <span className="sj-tool-card__title">
                          <strong>{item.title}</strong>
                          {item.badge && (
                            <span className="sj-tool-card__badge">{item.badge}</span>
                          )}
                        </span>
                        <span className="sj-tool-card__sub">{item.subtitle}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
