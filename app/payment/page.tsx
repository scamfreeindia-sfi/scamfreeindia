import type { Metadata } from "next"
import { Suspense } from "react"
import Footer from "../components/Footer"
import Header from "../components/Header"
import OnlinePayment from "../components/OnlinePayment"

export const metadata: Metadata = {
    title: "Pay Online",
    description: "Pay your Inventour Legal LLP consultation fee securely online by UPI, card or net banking.",
    alternates: { canonical: "https://scamfreeindia.com/payment" },
}

export default function PaymentPage() {
    return (
        <div className="min-h-screen bg-brand-bg text-brand-primary">
            <Header />

            <main className="relative mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
                <div className="mb-8 mt-15 text-center sm:text-left">
                    <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                        Secure Online Payment
                    </h1>
                    <p className="mt-1 text-xs text-brand-secondary sm:text-sm">
                        Your payment goes to{" "}
                        <span className="font-semibold text-white">Inventour Legal LLP</span>{" "}
                        <span className="font-mono text-xs text-amber-400">(LLPIN: ACD-2916)</span>{" "}
                        and is processed by Cashfree Payments.
                    </p>
                </div>

                <Suspense
                    fallback={
                        <div role="status" className="mb-8 min-h-[420px] rounded-3xl bg-white p-6 text-slate-600 shadow-2xl sm:p-10">
                            Loading...
                        </div>
                    }
                >
                    <OnlinePayment />
                </Suspense>
            </main>

            <Footer />
        </div>
    )
}
