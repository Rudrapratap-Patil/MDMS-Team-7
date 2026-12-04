import { Profile as ProfileForm } from "../features/workspace/Account";
import { useState } from "react";
import { PageHeader } from "../components/UI";
export default function Profile() {
  const [tab, setTab] = useState("Profile");
  return (
    <>
      <PageHeader
        title="Profile & Settings"
        subtitle="Manage your account preferences."
      />
      <div className="panel">
        <div className="tabs">
          {["Profile", "Security", "Notifications"].map((t) => (
            <button
              className={tab === t ? "selected" : ""}
              onClick={() => setTab(t)}
              key={t}
            >
              {t}
            </button>
          ))}
        </div>
        <ProfileForm tab={tab} />
      </div>
    </>
  );
}
