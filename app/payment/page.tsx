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
        <div className="min-h-screen bg-white text-slate-800">
            <Header />

            <main className="relative mx-auto w-full max-w-6xl px-4 pb-16 pt-10 sm:px-6 lg:px-8">
                <div className="mb-8 mt-15 text-center sm:text-left">
                    <h1 className="text-3xl font-extrabold tracking-tight text-[#10264B] sm:text-4xl">
                        Secure Online Payment
                    </h1>
                    <p className="mt-2 text-slate-600">Your payment is processed by Cashfree Payments.</p>
                </div>

                <Suspense
                    fallback={
                        <div role="status" className="min-h-[560px] rounded-3xl border border-amber-200 bg-white p-6 text-slate-600 sm:p-10">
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
