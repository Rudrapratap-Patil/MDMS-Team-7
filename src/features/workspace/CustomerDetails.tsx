import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { message } from "../auth/session";
import API from "../../services/http";

interface CustomerDetailsResponse {
  id: number;
  name: string;
  email: string;
  phone: string;
  status?: string;
  isActive: boolean;
  meters: { id: number; number: string; isActive: boolean }[];
}

export default function CustomerDetails() {
  const { id } = useParams();
  const [customer, setCustomer] = useState<CustomerDetailsResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    setCustomer(null);
    setLoading(true);
    if (!id) {
      setError("Customer ID is missing.");
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    API.get<CustomerDetailsResponse>(`/customers/${id}`, {
      signal: controller.signal,
    })
      .then(({ data }) => setCustomer(data))
      .catch((cause) => {
        if (!controller.signal.aborted) setError(message(cause));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id]);

  if (loading) return <p>Loading customer…</p>;
  if (error || !customer)
    return <p role="alert">{error || "Customer not found."}</p>;

  return (
    <section className="md-panel">
      <h1>{customer.name}</h1>
      <p>
        {customer.email} · {customer.phone} ·{" "}
        {customer.isActive ? "Active" : "Deactivated"}
      </p>
      <h2>Assigned meters</h2>
      <ul>
        {customer.meters.map((meter) => (
          <li key={meter.id}>
            <Link to={"/zone/meters/" + meter.id}>
              {meter.number} · {meter.isActive ? "Active" : "Deactivated"}
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/zone/users">Back to customers</Link>
    </section>
  );
}
