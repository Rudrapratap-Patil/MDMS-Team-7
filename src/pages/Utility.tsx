import { Link } from "react-router-dom";
export default function Utility({title,description}:{title:string;description:string}){return <div className="utility"><div className="utility-mark">⚡</div><div className="eyebrow">MDMS · SYSTEM</div><h1>{title}</h1><p>{description}</p><Link className="primary-btn button-link" to="/login">Back to Login</Link></div>}
