import { useEffect, useState } from 'react';

function KeysDemo() {
  const [items, setItems] = useState(['Alpha', 'Beta', 'Gamma']);
  return (
    <div>
      {items.map((name, i) => (
        <div key={i}>
          {name} <input placeholder="type here" />
        </div>
      ))}
      <button onClick={() => setItems((xs) => xs.slice(1))}>Remove first</button>
    </div>
  );
}
function SnapshotDemo() {
  const [count, setCount] = useState(0);
  return (
    <div>
      <p>{count}</p>
      <button onClick={() => { setCount(count + 1); setCount(count + 1); setCount(count + 1); }}>+3 (broken)</button>
      <button onClick={() => { setCount((c) => c + 1); setCount((c) => c + 1); setCount((c) => c + 1); }}>+3 (fixed)</button>
    </div>
  );
}

function EffectDemo() {
  useEffect(() => {
    console.log('effect: subscribe');
    return () => console.log('cleanup: unsubscribe');
  }, []);
  return <p>Open the console: in development you'll see subscribe, unsubscribe, subscribe.</p>;
}

export function LabPage() {
  return (<><KeysDemo /><SnapshotDemo /><EffectDemo /></>);
}