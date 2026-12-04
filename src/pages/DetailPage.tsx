import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { downloadPdf } from "../features/workspace/data";
import { api } from "../services/api";
import { PageHeader, DataTable } from "../components/UI";
import type { Bill, Meter, Zone, BillDay, User } from "../types";

export default function DetailPage({
  kind,
}: {
  kind: "bill" | "meter" | "zone";
}) {
  const params = useParams();

  const [record, setRecord] = useState<Record<string, unknown> | null>(null);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        if (kind === "bill") {
          const [bills, days] = await Promise.all([
            api.bills(),
            api.billDays(),
          ]);

          const b = (bills as Bill[]).find((x) => x.id === params.billId);

          if (active) {
            // Fixed: Convert Bill object into Record
            setRecord(b ? { ...b } : null);

            setRows(
              (days as BillDay[]).filter(
                (x) => x.billId === params.billId,
              ) as unknown as Record<string, unknown>[],
            );
          }
        }

        if (kind === "meter") {
          const [meters, users] = await Promise.all([
            api.meters(),
            api.users(),
          ]);

          const m = (meters as Meter[]).find((x) => x.id === params.meterId);

          const owner = (users as User[]).find((x) => x.id === m?.ownerId);

          if (active) {
            setRecord(
              m ? { ...m, ownerName: owner?.name ?? "Unknown owner" } : null,
            );
          }
        }

        if (kind === "zone") {
          const [zones, meters, users] = await Promise.all([
            api.zones(),
            api.meters(),
            api.users(),
          ]);

          const z = (zones as Zone[]).find((x) => x.id === params.zoneId);

          if (active) {
            // Fixed: Convert Zone object into Record
            setRecord(z ? { ...z } : null);

            setRows(
              (meters as Meter[])
                .filter((x) => x.zoneId === params.zoneId)
                .map((m) => ({
                  ...m,
                  owner:
                    (users as User[]).find((u) => u.id === m.ownerId)?.name ??
                    m.ownerId,
                })),
            );
          }
        }
      } catch {
        if (active) {
          setRecord(null);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [kind, params.billId, params.meterId, params.zoneId]);

  const title =
    kind === "bill"
      ? "Bill details"
      : kind === "meter"
        ? "Meter details"
        : "Zone details";

  return (
    <>
      <PageHeader
        title={title}
        subtitle="Account-scoped details loaded from JSON Server."
      />

      <div className="panel">
        <h3>{record ? String(record.id) : "Record not found"}</h3>

        {record && (
          <div className="detail-grid">
            {Object.entries(record).map(([k, v]) => (
              <div key={k}>
                <small>{k.replace(/([A-Z])/g, " $1")}</small>
                <b>{String(v ?? "—")}</b>
              </div>
            ))}
          </div>
        )}

        {kind === "bill" && (
          <>
            <button
              className="secondary-btn"
              disabled={!record}
              onClick={() =>
                record &&
                downloadPdf("Bill " + record.id, [
                  ...Object.entries(record).map(
                    ([key, value]) => key + ": " + value,
                  ),
                  ...rows.map(
                    (r) => r.date + " | " + r.consumption + " kWh | " + r.cost,
                  ),
                ])
              }
            >
              Download PDF
            </button>
            <button className="secondary-btn" onClick={() => window.print()}>
              Print bill
            </button>
          </>
        )}
      </div>

      {rows.length > 0 && (
        <>
          <h3 className="section-title">
            {kind === "bill" ? "Daily readings" : "Related meters"}
          </h3>

          <DataTable
            rows={rows}
            columns={
              kind === "bill"
                ? ["date", "reading", "consumption", "cost"]
                : ["id", "owner", "status", "lastReading", "tariffCategory"]
            }
          />
        </>
      )}
    </>
  );
}
