import { useContext, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { AuthContext, message } from "../features/auth/session";
import API from "../services/http";
import { PageHeader, DataTable } from "../components/UI";

type DetailRecord = Record<string, unknown>;
interface BillDetails {
  bill: {
    id: number;
    customerId: number;
    month: string;
    amount: number;
    dueDate: string;
    status: string;
    paidOn: string | null;
    meterId: number | null;
    meterNumber: string | null;
  };
  days: { date: string; reading: number; consumption: number; cost: number }[];
}
interface MeterDetails {
  id: number;
  number: string;
  ownerId: number;
  ownerName: string;
  zoneId: number | null;
  zoneName: string | null;
  address: string;
  isActive: boolean;
  installedOn: string;
  tariffCategory: string;
  lastReading: number;
}
interface ZoneDetails {
  id: number;
  name: string;
  location: string;
  pincode: string;
  description: string;
  isActive: boolean;
  adminName: string | null;
  meterCount: number;
  activeMeterCount: number;
  customerCount: number;
  latitude: number | null;
  longitude: number | null;
}

export default function DetailPage({
  kind,
}: {
  kind: "bill" | "meter" | "zone";
}) {
  const params = useParams();
  const user = useContext(AuthContext)!;
  const [record, setRecord] = useState<DetailRecord | null>(null);
  const [rows, setRows] = useState<DetailRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setRecord(null);
    setRows([]);

    const load = async () => {
      if (kind === "bill") {
        const id = params.billId;
        if (!id) throw new Error("Bill ID is missing.");
        const path =
          user.area === "user" ? `/me/bills/${id}` : `/bills/${id}`;
        const { data } = await API.get<BillDetails>(path, {
          signal: controller.signal,
        });
        setRecord({ ...data.bill });
        setRows(data.days.map((day) => ({ ...day })));
        return;
      }

      if (kind === "meter") {
        const id = params.meterId;
        if (!id) throw new Error("Meter ID is missing.");
        const { data } = await API.get<MeterDetails>(`/meters/${id}`, {
          signal: controller.signal,
        });
        setRecord({
          ...data,
          status: data.isActive ? "Active" : "Deactivated",
          installedDate: data.installedOn,
        });
        return;
      }

      const id = params.zoneId;
      if (!id) throw new Error("Zone ID is missing.");
      const [{ data: zone }, { data: meters }] = await Promise.all([
        API.get<ZoneDetails>(`/zones/${id}`, { signal: controller.signal }),
        API.get<{ items: MeterDetails[] }>("/meters", {
          params: { zoneId: id, page: 1, pageSize: 100 },
          signal: controller.signal,
        }),
      ]);
      setRecord({
        ...zone,
        status: zone.isActive ? "Active" : "Deactivated",
      });
      setRows(
        meters.items.map((meter) => ({
          ...meter,
          owner: meter.ownerName,
          status: meter.isActive ? "Active" : "Deactivated",
          lastReading: meter.lastReading,
        })),
      );
    };

    load()
      .catch((cause) => {
        if (!controller.signal.aborted) setError(message(cause));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [kind, user.area, params.billId, params.meterId, params.zoneId]);

  const title =
    kind === "bill"
      ? "Bill details"
      : kind === "meter"
        ? "Meter details"
        : "Zone details";

  async function downloadBill() {
    if (!record) return;
    try {
      const { data } = await API.get<Blob>(`/bills/${record.id}/pdf`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `bill-${record.id}.pdf`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause) {
      setError(message(cause));
    }
  }

  return (
    <>
      <PageHeader
        title={title}
        subtitle="Account-scoped details loaded from the MDMS API."
      />
      {error && <p role="alert">{error}</p>}
      {loading ? (
        <div className="loading panel">Loading details…</div>
      ) : (
        <div className="panel">
          <h3>{record ? String(record.id) : "Record not found"}</h3>
          {record && (
            <div className="detail-grid">
              {Object.entries(record).map(([key, value]) => (
                <div key={key}>
                  <small>{key.replace(/([A-Z])/g, " $1")}</small>
                  <b>{String(value ?? "—")}</b>
                </div>
              ))}
            </div>
          )}
          {kind === "bill" && (
            <>
              <button
                className="secondary-btn"
                disabled={!record}
                onClick={downloadBill}
              >
                Download bill PDF
              </button>
              <button className="secondary-btn" onClick={() => window.print()}>
                Print bill
              </button>
            </>
          )}
        </div>
      )}
      {!loading && rows.length > 0 && (
        <>
          <h3 className="section-title">
            {kind === "bill" ? "Daily readings" : "Related meters"}
          </h3>
          <DataTable
            rows={rows}
            columns={
              kind === "bill"
                ? ["date", "reading", "consumption", "cost"]
                : ["id", "ownerName", "status", "lastReading", "tariffCategory"]
            }
          />
        </>
      )}
    </>
  );
}
