import * as React from 'react';
import { ArrowRight, BusFront, X } from 'lucide-react';
import { SOYA, SOYA_DAY, SOYA_STAY, SOYA_TIMETABLE, SOYA_TRANSFER } from '@/data/soya-route';
import { useTravelStore } from '@/store/useTravelStore';
import type { DayPlan } from '@/types/travel';
import '@/styles/soya-guide.css';

export function SoyaShortcut() {
  const hasRoute = useTravelStore((s) => s.itineraries[s.season][SOYA_DAY - 1]?.spots.some((item) => item.poiId === SOYA.cape));
  function openRoute() {
    const store = useTravelStore.getState();
    store.setPlayback({ isPlaying: false });
    store.setSelectedPoiId(null);
    if (hasRoute) {
      store.setSelectedDay(SOYA_DAY);
      store.setActiveView('hero-atlas');
    } else {
      store.setSelectedPoiId(SOYA.cape);
      store.setActiveView('itinerary-studio');
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  return (
    <button className="soya-link" type="button" onClick={openRoute}>
      <BusFront size={17} />{hasRoute ? '第 28 天 · 稚内往返宗谷岬' : '查看宗谷岬详情'}<ArrowRight size={15} />
    </button>
  );
}

export function SoyaGuide({ day }: { day: DayPlan }) {
  const dialog = React.useRef<HTMLDialogElement>(null);
  const label = React.useId();
  const outsideFeed = !day.dateISO || day.dateISO < SOYA_TIMETABLE.validFrom || day.dateISO > SOYA_TIMETABLE.validThrough;
  const close = () => dialog.current?.close();
  return (
    <div className="soya-guide">
      <button type="button" className="soya-open" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog">
        <BusFront size={19} aria-hidden="true" />
        <span><strong>稚内 ⇄ 宗谷岬</strong><small>13:30 出发 · 15:20 回程</small></span>
        <b>往返时刻表 <ArrowRight size={14} /></b>
      </button>
      <dialog ref={dialog} className="soya-dialog" aria-labelledby={label}
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
        <div className="soya-sheet">
          <header>
            <div><small>宗谷巴士 · 天北宗谷岬线</small><h2 id={label}>稚内站前 ⇄ 宗谷岬</h2></div>
            <button type="button" onClick={close} aria-label="关闭时刻表"><X size={18} /></button>
          </header>
          <p>从旭川乘 09:00 的特急宗谷号，12:42 抵达 JR 稚内站。准点时有 {SOYA_TRANSFER} 分钟换乘，先确认往返班次，13:20 前到站前 <strong>1 号乘车处</strong>。</p>
          <div className="soya-schedule">
            {(['outward', 'inward'] as const).map((direction) => (
              <table key={direction}>
                <caption>{direction === 'outward' ? '去程 · 稚内发' : '回程 · 宗谷岬发'}</caption>
                <thead><tr><th scope="col">出发</th><th scope="col">到达</th></tr></thead>
                <tbody>{SOYA_TIMETABLE[direction].map(([from, to]) => (
                  <tr key={from} data-selected={from === '13:30' || from === '15:20'}>
                    <td>{from}</td><td>{to}</td>
                  </tr>
                ))}</tbody>
              </table>
            ))}
          </div>
          <h3>海角停留 {SOYA_STAY} 分钟</h3>
          <p>在<span lang="ja">「宗谷岬」</span>下车，别在前面的<span lang="ja">「宗谷」</span>下车。14:20 先找回程站牌，14:25 到碑前。拍照 40 分钟，15:05 离开纪念碑，15:10 回到站牌，15:20 上车，16:18 到稚内。</p>
          <p>《铃兰盛放于余白》中，遥在白色三角碑旁为诗音留出合影的位置。《含羞草的告白》第五卷中，咲马与汐从北海道的修学旅行走到这里。</p>
          <h3>车票与备用方案</h3>
          <p>普通成人单程 1,600 日元，往返 3,200 日元。窗口如有纪念往返票可询价，参考价 2,880 日元。JR 通票不含巴士。</p>
          <p>{day.season === 'winter' ? '遇吹雪或封路留在稚内。次日路况恢复，可用 09:30 去程和 11:04 回程替代港口散步，12:04 回站。' : '若次日要赶早船，勿把往返顺延到次日上午。'}错过 15:20 后下一班是 19:16。19:30 从稚内出发已赶不上当日回程。</p>
          <p className="soya-note">{outsideFeed ? '所选日期超出了已收录的班次日历，仅供规划。' : ''}日本当地时间，参照 2026 年 12 月 1 日改版时刻表。临时停运、站台、票价与当日班次请向运营方确认。</p>
          <footer>
            <a href="http://www.soyabus.co.jp/routebus/wakkanai" target="_blank" rel="noreferrer">宗谷巴士时刻表 ↗</a>
            <a href="https://ckan.hoda.jp/dataset/gtfs-data/resource/04e3efd7-29fd-4295-ab8d-d27933f94bbc" target="_blank" rel="noreferrer">北海道交通数据 ↗</a>
          </footer>
          <small>往返路线根据 HODA 宗谷巴士站点（Jorudan）与日本国土交通省 N13-24 道路简化绘制，<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>。图线仅供参考。</small>
        </div>
      </dialog>
    </div>
  );
}
