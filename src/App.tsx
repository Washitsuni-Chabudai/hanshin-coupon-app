import React, { useState, useEffect, useMemo } from 'react';
import liff from '@line/liff';

// ==========================================
// 1. 定数・デザイン定義 (Tailwind風に管理)
// ==========================================
const COLORS = {
  hanshin: '#009944',
  line: '#06C755',
  lineDark: '#05a848',
  once: { bg: '#FFF0ED', text: '#FF5252' },
  repeat: { bg: '#E3F2FD', text: '#1976D2' },
};

const LAYOUTS = [
  { id: 1, label: '1. Standard' },
  { id: 2, label: '2. Horizontal' },
  { id: 3, label: '3. Grid' },
  { id: 4, label: '4. Modern' },
  { id: 5, label: '5. Minimal' },
];

const REGIONS = [
  { id: 'all', label: 'すべて' },
  { id: 'osaka', label: '大阪エリア' },
  { id: 'hyogo', label: '兵庫エリア' },
  { id: 'kyoto', label: '京都エリア' },
  { id: 'other', label: 'その他のエリア' },
];

interface Coupon {
  id: number;
  name: string;
  type: 'once' | 'repeat';
  region: 'osaka' | 'hyogo' | 'kyoto' | 'other' | 'all';
  issued: boolean;
  expiry: string;
  desc: string;
  img: string;
}

// ==========================================
// 2. ユーティリティ (日付計算・ラベル)
// ==========================================
const utils = {
  getExpiryStatus: (dateStr: string) => {
    const today = new Date('2026-03-27'); // デモ基準日
    const expiry = new Date(dateStr);
    const diff = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diff >= 0 && diff <= 3) return { text: `あと${diff}日！`, isUrgent: true };
    return { text: "2026.05.31まで", isUrgent: false };
  },
  getRegionPrefix: (region: string) => {
    const labels: Record<string, string> = { 
      osaka: '【大阪】', hyogo: '【兵庫】', kyoto: '【京都】', other: '【その他】', all: '【共通】' 
    };
    return labels[region] || '';
  }
};

// ==========================================
// 3. カスタムフック (ロジック抽出)
// ==========================================
const useCouponApp = () => {
  const [activeLayout, setActiveLayout] = useState(2);
  const [filter, setFilter] = useState('all');
  const [selectedCoupon, setSelectedCoupon] = useState<Coupon | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    liff.init({ liffId: import.meta.env.VITE_LIFF_ID })
      .then(() => setLoading(false))
      .catch(console.error);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleIssue = async (coupon: Coupon) => {
    if (!liff.isInClient()) {
      showToast("ブラウザ版のため送信をスキップしました");
      setSelectedCoupon(null);
      return;
    }
    try {
      await liff.sendMessages([{ type: 'text', text: `${coupon.name}を発行しました。` }]);
      setSelectedCoupon(null);
      showToast("発行しました！トーク画面を確認してください");
    } catch {
      showToast("送信エラーが発生しました");
    }
  };

  return {
    state: { loading, activeLayout, filter, selectedCoupon, toast },
    actions: { setActiveLayout, setFilter, setSelectedCoupon, handleIssue },
  };
};

// ==========================================
// 4. 内部コンポーネント (UIパーツ)
// ==========================================

// 共通バッジ
const Badge: React.FC<{ type: 'once' | 'repeat' }> = ({ type }) => (
  <span className="text-[10px] px-1.5 py-0.5 rounded font-bold" 
    style={{ backgroundColor: COLORS[type].bg, color: COLORS[type].text }}>
    {type === 'once' ? '1回限り' : '何度でも'}
  </span>
);

// 発行済みタグ
const IssuedTag: React.FC<{ mini?: boolean }> = ({ mini }) => (
  <div className={`absolute bg-black/75 text-white font-bold rounded z-10 ${
    mini ? 'text-[8px] px-1 py-0.5 top-0.5 right-0.5' : 'text-[11px] px-2 py-0.5 top-2 right-2'
  }`}>
    {mini ? '済' : '発行済み'}
  </div>
);

// クーポンカード (レイアウト別の出し分けを整理)
const CouponCard: React.FC<{ coupon: Coupon; layout: number; onOpen: (c: Coupon) => void }> = ({ coupon, layout, onOpen }) => {
  const expiry = utils.getExpiryStatus(coupon.expiry);
  const prefix = utils.getRegionPrefix(coupon.region);
  const imgUrl = `https://picsum.photos/seed/hanshin-${coupon.img}/1000/665`;

  // パターン2: Horizontal (横型)
  if (layout === 2) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex h-[135px] overflow-hidden animate-in fade-in slide-in-from-right-4">
        <div className="w-[130px] relative flex-shrink-0 bg-gray-200">
          <img src={imgUrl} className="w-full h-full object-cover" alt="" />
          {coupon.issued && <IssuedTag />}
        </div>
        <div className="p-2.5 flex-1 flex flex-col justify-between">
          <div>
            <Badge type={coupon.type} />
            <h3 className="text-[13px] font-bold mt-1 leading-tight text-gray-900">
              <span style={{ color: COLORS.hanshin }}>{prefix}</span>{coupon.name}
            </h3>
          </div>
          <div className="flex justify-between items-end">
            <span className="text-[11px] text-gray-400 font-bold mb-1">{expiry.text}</span>
            <button onClick={() => onOpen(coupon)} className="text-white text-[13px] font-bold px-4 py-1.5 rounded-lg active:translate-y-[2px] transition-all"
              style={{ backgroundColor: COLORS.line, boxShadow: `0 3px 0 ${COLORS.lineDark}` }}>発行</button>
          </div>
        </div>
      </div>
    );
  }

  // パターン5: Minimal
  if (layout === 5) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex items-center p-3 gap-3 animate-in fade-in">
        <div className="w-[70px] h-[46px] relative rounded flex-shrink-0 bg-gray-200 overflow-hidden">
          <img src={imgUrl} className="w-full h-full object-cover" alt="" />
          {coupon.issued && <IssuedTag mini />}
        </div>
        <div className="flex-1">
          <Badge type={coupon.type} />
          <h3 className="font-bold text-sm leading-tight mt-1">
            <span style={{ color: COLORS.hanshin }}>{prefix}</span>{coupon.name}
          </h3>
        </div>
        <button onClick={() => onOpen(coupon)} className="text-white px-4 py-1.5 rounded-lg font-bold text-xs" style={{ backgroundColor: COLORS.line }}>発行</button>
      </div>
    );
  }

  // その他 (Standard, Grid, Modern)
  const isGrid = layout === 3;
  const isModern = layout === 4;
  return (
    <div className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden animate-in fade-in ${isModern ? 'mb-6 border-none shadow-none' : ''}`}>
      <div className={`relative bg-gray-200 overflow-hidden aspect-[1000/665] ${isModern ? 'rounded-2xl shadow-lg' : ''}`}>
        <img src={imgUrl} className="w-full h-full object-cover" alt="" />
        {coupon.issued && <IssuedTag />}
      </div>
      <div className={isModern ? 'py-3 px-1' : 'p-3'}>
        <Badge type={coupon.type} />
        <h3 className={`font-bold leading-tight mt-1 ${isGrid ? 'text-[12px] h-[36px]' : isModern ? 'text-lg' : 'text-base'}`}>
          <span style={{ color: COLORS.hanshin }}>{prefix}</span>{coupon.name}
        </h3>
        <div className="flex justify-between text-[12px] mt-2 text-gray-400 font-bold items-center">
          <span>有効期限</span>
          <span className={expiry.isUrgent ? 'text-red-600' : ''}>{expiry.text}</span>
        </div>
        <button onClick={() => onOpen(coupon)} className="w-full mt-3 py-2.5 text-white rounded-lg font-bold text-sm active:scale-95 transition-transform"
          style={{ backgroundColor: COLORS.line, boxShadow: `0 3px 0 ${COLORS.lineDark}` }}>発行</button>
      </div>
    </div>
  );
};

// ==========================================
// 5. メインアプリ
// ==========================================
const App: React.FC = () => {
  const { state, actions } = useCouponApp();

  // クーポンデータ (useMemoでメモ化)
  const allCoupons: Coupon[] = useMemo(() => [
    { id: 1, name: "PA限定挽きたてコーヒー100円引", type: "once", region: "all", issued: true, expiry: '2026-05-31', desc: "全PAの自動販売機・カフェで利用可能。", img: "coffee" },
    { id: 2, name: "ハイオク・レギュラー 5円/L引き", type: "repeat", region: "hyogo", issued: false, expiry: '2026-03-29', desc: "兵庫エリアの対象ガソリンスタンドで何度でも。", img: "gas" },
    { id: 3, name: "名物たこ焼きセット100円OFF", type: "once", region: "osaka", issued: false, expiry: '2026-05-31', desc: "大阪PA内のフードコート限定メニューです。", img: "food" },
    { id: 4, name: "地元特産お土産 10%割引券", type: "once", region: "hyogo", issued: true, expiry: '2026-04-15', desc: "3,000円以上のお買い上げでご利用いただけます。", img: "gift" },
    { id: 5, name: "ワイパー無料点検サービス", type: "repeat", region: "other", issued: false, expiry: '2026-06-30', desc: "雨の日の安全運転のために。提携店舗で実施中。", img: "car" },
    { id: 6, name: "展望レストラン ドリンク1杯無料", type: "once", region: "osaka", issued: false, expiry: '2026-04-10', desc: "お食事をご注文の方にソフトドリンクを一杯サービス。", img: "drink" },
    { id: 7, name: "SA限定 ソフトクリーム50円引", type: "repeat", region: "osaka", issued: false, expiry: '2026-08-31', desc: "人気の濃厚バニラソフトが期間中何度でもお得に。", img: "icecream" },
    { id: 8, name: "カーウォッシュ 200円割引", type: "repeat", region: "hyogo", issued: false, expiry: '2026-05-20', desc: "自動洗車機をご利用の際にご提示ください。", img: "wash" },
    { id: 9, name: "特選牛ステーキ重 200円引", type: "once", region: "other", issued: false, expiry: '2026-04-05', desc: "ボリューム満点の人気メニューを特別価格で。", img: "meat" },
    { id: 10, name: "リフレッシュマッサージ10分延長", type: "once", region: "other", issued: false, expiry: '2026-12-31', desc: "運転の疲れを癒やすリラクゼーションコーナーで利用可能。", img: "relax" }
  ], []);

  const filteredCoupons = allCoupons.filter(c => state.filter === 'all' || c.region === state.filter || c.region === 'all');

  if (state.loading) return <div className="flex items-center justify-center min-h-screen">Loading...</div>;

  return (
    <div className="bg-[#F5F7F9] min-h-screen pb-[calc(1rem+env(safe-area-inset-bottom))]">
      
      {/* トースト表示 */}
      {state.toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[5000] bg-black/80 text-white px-6 py-3 rounded-full text-sm font-bold animate-in fade-in slide-in-from-bottom-4">
          {state.toast}
        </div>
      )}

      {/* デモ用レイアウト切替 */}
      <div className="flex bg-[#333] overflow-x-auto p-1.5 gap-1.5 sticky top-0 z-[2000] no-scrollbar">
        {LAYOUTS.map(l => (
          <button key={l.id} onClick={() => actions.setActiveLayout(l.id)}
            className={`flex-shrink-0 px-3 py-1.5 text-[10px] rounded transition-colors ${state.activeLayout === l.id ? 'text-white' : 'bg-[#555] text-gray-300'}`}
            style={state.activeLayout === l.id ? { backgroundColor: COLORS.line } : {}}>
            {l.label}
          </button>
        ))}
      </div>

      {/* ガイドセクション */}
      <section className="bg-white m-3 p-4 rounded-xl border-2 border-[#E8EFF5]">
        <h2 className="text-[15px] font-bold mb-3 text-center">クーポンの受け取り・利用方法</h2>
        <div className="space-y-2">
          {[
            { n: 1, t: "クーポンを発行する", s: "発行ボタンを押すと、トーク画面にクーポンが届きます。" },
            { n: 2, t: "クーポンを獲得する", s: "届いたクーポン内の獲得ボタンを押すと、保存が完了します。" },
            { n: 3, t: "マイクーポンから使う", s: "保存したクーポンは「マイクーポン」からいつでも使えます。" }
          ].map(step => (
            <div key={step.n} className="flex items-start gap-3">
              <div className="w-5 h-5 text-white rounded-full flex items-center justify-center flex-shrink-0 font-bold text-[12px] mt-0.5" style={{ backgroundColor: COLORS.hanshin }}>{step.n}</div>
              <div>
                <p className="font-bold text-[#444] leading-tight text-sm">{step.t}</p>
                <p className="text-[11px] text-[#666] leading-tight">{step.s}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* フィルタエリア */}
      <nav className="flex gap-2 p-2.5 bg-white border-b border-gray-200 overflow-x-auto sticky top-[37px] z-[1000] no-scrollbar">
        {REGIONS.map(r => (
          <button key={r.id} onClick={() => actions.setFilter(r.id)}
            className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-bold border transition-all ${state.filter === r.id ? 'text-white' : 'bg-white text-gray-600 border-gray-300'}`}
            style={state.filter === r.id ? { backgroundColor: COLORS.hanshin, borderColor: COLORS.hanshin } : {}}>
            {r.label}
          </button>
        ))}
      </nav>

      {/* メインリスト */}
      <div className={`p-3 min-h-[300px] ${state.activeLayout === 3 ? 'grid grid-cols-2 gap-2.5' : 'space-y-4'}`}>
        {filteredCoupons.map(coupon => (
          <CouponCard key={coupon.id} coupon={coupon} layout={state.activeLayout} onOpen={actions.setSelectedCoupon} />
        ))}
      </div>

      {/* モーダル */}
      {state.selectedCoupon && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center p-5 bg-black/80 animate-in fade-in" onClick={() => actions.setSelectedCoupon(null)}>
          <div className="bg-white rounded-[20px] w-full max-w-[400px] overflow-hidden relative" onClick={e => e.stopPropagation()}>
            <button className="absolute top-3 right-3 w-8 h-8 bg-black/50 text-white rounded-full flex items-center justify-center text-xl font-bold z-10" onClick={() => actions.setSelectedCoupon(null)}>×</button>
            <div className="aspect-[1000/665] w-full">
              <img src={`https://picsum.photos/seed/hanshin-${state.selectedCoupon.img}/1000/665`} className="w-full h-full object-cover" alt="" />
            </div>
            <div className="p-5">
              <Badge type={state.selectedCoupon.type} />
              <h3 className="text-lg font-bold mt-2 leading-tight">
                <span style={{ color: COLORS.hanshin }}>{utils.getRegionPrefix(state.selectedCoupon.region)}</span>
                {state.selectedCoupon.name}
              </h3>
              <p className="text-sm text-gray-600 mt-3">{state.selectedCoupon.desc}</p>
              <button onClick={() => actions.handleIssue(state.selectedCoupon!)} className="w-full mt-6 py-4 text-white rounded-xl font-bold text-lg active:scale-95 transition-transform shadow-lg" style={{ backgroundColor: COLORS.line }}>
                クーポンを発行する
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;