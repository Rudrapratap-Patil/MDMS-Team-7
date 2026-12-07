import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../../../services/http";
interface Mail {
  id: string;
  to: string;
  subject: string;
  body: string;
  link: string;
  time: string;
  decision?: string;
  delivery?: string;
}
export default function Mailbox() {
  const [mail, setMail] = useState<Mail[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    API.get<Mail[]>("/dev/mailbox")
      .then((r) => setMail(r.data))
      .catch(() => setError("Mailbox unavailable."));
  }, []);
  return (
    <>
      <h1>Local training mailbox</h1>
      {error || (!mail.length && "No messages yet.")}
      {mail.map((item) => (
        <article key={item.id}>
          <h2>{item.subject}</h2>
          <p>
            {item.to} · {item.time}
          </p>
          <p>{item.body}</p>
          {item.decision ? <>
            <p>{item.delivery} ? Verification {item.decision}</p>
            {item.decision === "pending" && <div>
              <Link className="primary-btn" to={item.link + "?choice=accept"}>Accept</Link>
              <Link className="secondary-btn" to={item.link + "?choice=reject"}>Reject</Link>
            </div>}
          </> : <Link to={item.link}>Open link</Link>}
        </article>
      ))}
    </>
  );
}
