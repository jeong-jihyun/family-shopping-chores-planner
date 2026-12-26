import { Pic } from './ui';
export default function Soon({ title, pic, stage, lines }: { title: string; pic: string; stage: string; lines: string[] }) {
  return (
    <div className="nar"><h1>{title}</h1>
      <div className="panel p soon"><Pic k={pic} /><h2>{stage}에서 열려요</h2><ul>{lines.map(l => <li key={l}>{l}</li>)}</ul></div>
    </div>
  );
}
