import React, { useState, useEffect, useMemo } from 'react';
import liff from '@line/liff';

// ==========================================
// 1. 型定義 & 定数
// ==========================================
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

const REGIONS = [
  { id: 'all', label: 'すべて' },
  { id: 'osaka', label: '大阪エリア' },
  { id: 'hyogo', label: '兵庫エリア' },
  { id: 'kyoto', label: '京都エリア' },
  { id: 'other', label: 'その他のエリア' },
];

const LAYOUTS = [
  { id: 1, label: '1. Standard' },
  { id: 2, label: '2. Horizontal' }, // パターン2
  { id: 3, label: '3. Grid' },
  { id: 4, label: '4. Modern' },
  { id: 5, label: '5. Minimal' },
];

// ==========================================
// 2. メインコンポーネント
// ==========================================
const App: React.FC = () => {
  const [activeLayout, setActiveLayout] = useState(2); // デフォルトをパターン2に設定
  const [filter, setFilter] = useState('all');
  const [selectedCoupon, setSelectedCoupon] = useState<Coupon | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // クーポンデータ
  const coupons: Coupon[] = useMemo(() => [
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

  useEffect(() => {
    liff.init({ liffId: import.meta.env.VITE_LIFF_ID }).then(() => {
      setLoading(false);
    }).catch(console.error);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleIssue = async (coupon: Coupon) => {
    const messageText = `${coupon.name}を発行しました。`;
    if (!liff.isInClient()) {
      showToast("ブラウザ版のため送信をスキップしました");
      setSelectedCoupon(null);
      return;
    }

    try {
      await liff.sendMessages([{ type: 'text', text: messageText }]);
      setSelectedCoupon(null);
      showToast("発行しました！トーク画面を確認してください");
    } catch (error) {
      showToast("送信エラーが発生しました");
    }
  };

  const filteredCoupons = coupons.filter(c => filter === 'all' || c.region === filter || c.region === 'all');

  const getRegionLabel = (region: string) => {
    const labels: Record<string, string> = { osaka: '【大阪】', hyogo: '【兵庫】', kyoto: '【京都】', other: '【その他】', all: '【共通】' };
    return labels[region] || '';
  };

  if (loading) return <div className="flex items-center justify-center min-h-screen">Loading...</div>;

  return (
    <div className="bg-[#F5F7F9] min-h-screen font-sans text-gray-900 pb-[calc(1rem+env(safe-area-inset-bottom))]">
      
      {/* トースト */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[5000] bg-black/80 text-white px-6 py-3 rounded-full text-sm font-bold animate-in fade-in slide-in-from-bottom-4">
          {toast}
        </div>
      )}

      {/* デモ用ナビ */}
      <div className="flex bg-[#333] overflow-x-auto p-1.5 gap-1.5 sticky top-0 z-[2000]">
        {LAYOUTS.map(l => (
          <button key={l.id} onClick={() => setActiveLayout(l.id)}
            className={`flex-shrink-0 px-3 py-1.5 text-[10px] rounded transition-colors ${activeLayout === l.id ? 'bg-[#06C755] text-white' : 'bg-[#555] text-gray-300'}`}>
            {l.label}
          </button>
        ))}
      </div>

      {/* ガイド */}
      <section className="bg-white m-2 p-4 rounded-xl border-2 border-[#E8EFF5]">
        <h2 className="text-[15px] font-bold mb-3 text-center">クーポンの受け取り・利用方法</h2>
        <div className="space-y-2">
          {[
            { n: 1, t: "クーポンを発行する", s: "発行ボタンを押すと、トーク画面にクーポンが届きます。" },
            { n: 2, t: "クーポンを獲得する", s: "届いたクーポン内の獲得ボタンを押すと、保存が完了します。" },
            { n: 3, t: "マイクーポンから使う", s: "保存したクーポンは「マイクーポン」からいつでも使えます。" }
          ].map(step => (
            <div key={step.n} className="flex items-start gap-3 text-sm">
              <div className="w-5 h-5 bg-[#009944] text-white rounded-full flex items-center justify-center flex-shrink-0 font-bold text-[12px] mt-0.5">{step.n}</div>
              <div>
                <p className="font-bold text-[#444] leading-tight">{step.t}</p>
                <p className="text-[11px] text-[#666] leading-tight">{step.s}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 text-[10px] color-[#777] bg-[#FDF2F2] p-2 rounded border border-[#FFE5E5]">
          ※「1回限り」のクーポンは、再発行した場合でも一度きりの使用となります。
        </div>
      </section>

      {/* フィルタ */}
      <nav className="flex gap-2 p-2.5 bg-white border-b border-gray-200 overflow-x-auto sticky top-[37px] z-[1000] no-scrollbar">
        {REGIONS.map(r => (
          <button key={r.id} onClick={() => setFilter(r.id)}
            className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-bold border transition-all ${filter === r.id ? 'bg-[#009944] text-white border-[#009944]' : 'bg-white text-gray-600 border-gray-300'}`}>
            {r.label}
          </button>
        ))}
      </nav>

      {/* クーポン一覧エリア */}
      <div className={`p-3 min-h-[300px] ${activeLayout === 3 ? 'grid grid-cols-2 gap-2.5' : 'space-y-4'}`}>
        {filteredCoupons.length > 0 ? filteredCoupons.map(coupon => (
          <CouponCard 
            key={coupon.id} 
            coupon={coupon} 
            layout={activeLayout} 
            onOpen={() => setSelectedCoupon(coupon)} 
            getRegionLabel={getRegionLabel} 
          />
        )) : (
          <div className="col-span-2 text-center py-20 text-gray-400 text-sm">現在、このエリアのクーポンはありません。</div>
        )}
      </div>

      {/* モーダル */}
      {selectedCoupon && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center p-5 bg-black/80 animate-in fade-in" onClick={() => setSelectedCoupon(null)}>
          <div className="bg-white rounded-[20px] w-full max-w-[400px] overflow-hidden relative" onClick={e => e.stopPropagation()}>
            <button className="absolute top-3 right-3 w-8 h-8 bg-black/50 text-white rounded-full flex items-center justify-center text-xl font-bold z-10" onClick={() => setSelectedCoupon(null)}>×</button>
            <div className="aspect-[1000/665] w-full">
              <img src={`https://picsum.photos/seed/hanshin-${selectedCoupon.img}/1000/665`} className="w-full h-full object-cover" alt="" />
            </div>
            <div className="p-5">
              <Badge type={selectedCoupon.type} />
              <h3 className="text-lg font-bold mt-2 leading-tight">
                <span className="text-[#009944] mr-1">{getRegionLabel(selectedCoupon.region)}</span>
                {selectedCoupon.name}
              </h3>
              <p className="text-sm text-gray-600 mt-3">{selectedCoupon.desc}</p>
              <p className="text-xs text-gray-400 mt-4 mb-5 text-right font-bold">有効期限：2026年5月31日まで</p>
              <button onClick={() => handleIssue(selectedCoupon)} className="w-full py-4 bg-[#06C755] text-white rounded-xl font-bold text-lg active:scale-95 transition-transform shadow-lg">
                クーポンを発行する
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ==========================================
// 3. サブコンポーネント
// ==========================================

const Badge: React.FC<{ type: 'once' | 'repeat' }> = ({ type }) => (
  <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${type === 'once' ? 'bg-[#FFF0ED] text-[#FF5252]' : 'bg-[#E3F2FD] text-[#1976D2]'}`}>
    {type === 'once' ? '1回限り' : '何度でも'}
  </span>
);

const CouponCard: React.FC<{ coupon: Coupon; layout: number; onOpen: () => void; getRegionLabel: (r: string) => string; }> = ({ coupon, layout, onOpen, getRegionLabel }) => {
  const imgUrl = `https://picsum.photos/seed/hanshin-${coupon.img}/1000/665`;
  const regionPrefix = getRegionLabel(coupon.region);

  // パターン2: Horizontal
  if (layout === 2) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex h-[135px] overflow-hidden animate-in fade-in slide-in-from-right-4">
        <div className="w-[130px] relative flex-shrink-0 bg-gray-200">
          <img src={imgUrl} className="w-full h-full object-cover" alt="" />
          {coupon.issued && <div className="absolute top-2 right-2 bg-black/75 text-white text-[10px] px-2 py-0.5 rounded font-bold">発行済み</div>}
        </div>
        <div className="p-2.5 flex-1 flex flex-col justify-between">
          <div>
            <Badge type={coupon.type} />
            <h3 className="text-[13px] font-bold mt-1 leading-tight text-gray-900">
              <span className="text-[#009944]">{regionPrefix}</span>{coupon.name}
            </h3>
          </div>
          <div className="flex justify-between items-end">
            <span className="text-[11px] text-gray-400 font-bold mb-1">2026.05.31まで</span>
            <button onClick={onOpen} className="bg-[#06C755] text-white text-[13px] font-bold px-4 py-1.5 rounded-lg shadow-[0_3px_0_#05a848] active:translate-y-[2px] active:shadow-none">発行</button>
          </div>
        </div>
      </div>
    );
  }

  // 簡易化のため他のレイアウトは標準カードで表示（必要に応じてパターン2と同様に分岐可能）
  const isMini = layout === 5;
  const isGrid = layout === 3;

  return (
    <div onClick={onOpen} className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden animate-in fade-in ${isMini ? 'flex items-center p-3 gap-3' : ''}`}>
      <div className={`${isMini ? 'w-[70px] h-[46px] rounded flex-shrink-0' : 'aspect-[1000/665]'} relative bg-gray-200 overflow-hidden`}>
        <img src={imgUrl} className="w-full h-full object-cover" alt="" />
        {!isMini && coupon.issued && <div className="absolute top-2 right-2 bg-black/75 text-white text-[11px] px-2 py-0.5 rounded font-bold">発行済み</div>}
      </div>
      <div className={`${isMini ? 'flex-1' : 'p-3'}`}>
        <Badge type={coupon.type} />
        <h3 className={`font-bold leading-tight mt-1 ${isMini ? 'text-sm' : isGrid ? 'text-[12px] h-[36px]' : 'text-base'}`}>
          <span className="text-[#009944]">{regionPrefix}</span>{coupon.name}
        </h3>
        {!isMini && (
          <>
            <div className="flex justify-between text-[12px] mt-2 text-gray-400 font-bold">
              <span>有効期限</span>
              <span>2026.05.31まで</span>
            </div>
            <button className="w-full mt-3 py-2.5 bg-[#06C755] text-white rounded-lg font-bold text-sm shadow-[0_3px_0_#05a848]">発行</button>
          </>
        )}
      </div>
      {isMini && <button className="bg-[#06C755] text-white px-4 py-1.5 rounded-lg font-bold text-xs">発行</button>}
    </div>
  );
};

export default App;