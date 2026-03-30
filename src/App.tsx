import React, { useState, useEffect } from 'react';
import liff from '@line/liff';

// フォームデータの型定義
interface SurveyData {
  gender: string;
  age: string;
  pref: string;
  agreed: boolean;
}

const App: React.FC = () => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [data, setData] = useState<SurveyData>({
    gender: '',
    age: '',
    pref: '',
    agreed: false
  });
  const [isLiffInit, setIsLiffInit] = useState(false);

  useEffect(() => {
    const liffId = import.meta.env.VITE_LIFF_ID;
    liff.init({ liffId })
      .then(() => setIsLiffInit(true))
      .catch((err) => console.error("LIFF Initialization failed", err));
  }, []);

  const handleNext = () => {
    if (step === 1) {
      if (!data.gender) return alert("性別を選択してください");
      setStep(2); // 明示的に数値を指定することで型エラーを回避
    } else if (step === 2) {
      if (!data.age) return alert("年代を選択してください");
      setStep(3);
    }
  };

  const handleSubmit = async () => {
    if (!data.agreed) return alert("規約への同意が必要です");
    if (!isLiffInit) return alert("LIFFの初期化を待ってください");

    try {
      await liff.sendMessages([{
        type: 'text',
        text: `【登録】\n性別: ${data.gender}\n年代: ${data.age}\n居住地: ${data.pref}`
      }]);
      liff.closeWindow();
    } catch (error) {
      alert("送信に失敗しました。LINEアプリ内で実行してください。");
    }
  };

  return (
    <div className="app-container" style={{ padding: '20px', maxWidth: '500px', margin: '0 auto' }}>
      <header style={{ marginBottom: '20px', textAlign: 'center' }}>
        <div style={{ fontSize: '12px', color: '#666' }}>STEP {step} / 3</div>
        <div style={{ height: '4px', background: '#eee', marginTop: '8px' }}>
          <div style={{ width: `${(step / 3) * 100}%`, height: '100%', background: '#06C755', transition: '0.3s' }} />
        </div>
      </header>

      {step === 1 && (
        <section>
          <h2>性別を教えてください</h2>
          <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            {['男性', '女性', 'その他'].map(g => (
              <button 
                key={g}
                onClick={() => setData({ ...data, gender: g })}
                style={{ flex: 1, padding: '15px', border: data.gender === g ? '2px solid #06C755' : '1px solid #ccc' }}
              >
                {g}
              </button>
            ))}
          </div>
          <button onClick={handleNext} style={nextBtnStyle}>次へ</button>
        </section>
      )}

      {step === 2 && (
        <section>
          <h2>年代を選択してください</h2>
          <select 
            value={data.age} 
            onChange={(e) => setData({ ...data, age: e.target.value })}
            style={{ width: '100%', padding: '12px', marginTop: '20px', fontSize: '16px' }}
          >
            <option value="">選択してください</option>
            <option value="20代">20代</option>
            <option value="30代">30代</option>
            <option value="40代">40代</option>
          </select>
          <button onClick={handleNext} style={nextBtnStyle}>次へ</button>
        </section>
      )}

      {step === 3 && (
        <section>
          <h2>最終確認</h2>
          <div style={{ background: '#f9f9f9', padding: '15px', borderRadius: '8px', marginTop: '20px' }}>
            <p>性別: {data.gender}</p>
            <p>年代: {data.age}</p>
          </div>
          <label style={{ display: 'block', marginTop: '20px' }}>
            <input type="checkbox" checked={data.agreed} onChange={(e) => setData({ ...data, agreed: e.target.checked })} />
            利用規約に同意する
          </label>
          <button onClick={handleSubmit} style={{ ...nextBtnStyle, background: data.agreed ? '#06C755' : '#ccc' }}>
            登録を完了する
          </button>
        </section>
      )}
    </div>
  );
};

const nextBtnStyle: React.CSSProperties = {
  width: '100%', padding: '15px', background: '#000', color: '#fff', 
  border: 'none', borderRadius: '8px', marginTop: '30px', fontWeight: 'bold'
};

export default App;