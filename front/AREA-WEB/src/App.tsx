import { useState } from 'react';
import Node from './components/node';

function App() {
  const [count, setCount] = useState(0);

  return (
    <main>
      <Node symbol="+" onClick={() => setCount((value) => value + 1)} />
      <Node symbol="-" onClick={() => setCount((value) => value - 1)} />
      <p>{count}</p>
    </main>
  );
}

export default App;
