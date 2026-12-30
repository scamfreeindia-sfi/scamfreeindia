"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { FormEvent, useEffect, useState } from "react"
import { createPayment, getPayment, openCheckout, type Payment } from "@/lib/payments"

const CHECK_EVERY_MS = 3000
const MAX_CHECKS = 40 // about 2 minutes
const MAX_CHECKS_WITHOUT_TRY = 5

const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-500/40"

const linkClass = "font-semibold text-[#10264B] underline decoration-amber-500 decoration-2 underline-offset-4"

const rupees = (amount: string | number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(amount))

const messageOf = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong. Please try again.")

/** With ?ref= it shows one payment link. Without it, visitors type the amount themselves. */
export default function OnlinePayment() {
    const params = useSearchParams()
    const token = params.get("ref")
    const order = params.get("order")

    return (
        <section aria-label="Pay online" className="overflow-hidden rounded-3xl border border-amber-200 bg-white text-slate-800 shadow-xl shadow-amber-900/5">
            {token ? <PaymentLink key={`${token}-${order}`} token={token} order={order} /> : <PaymentForm />}
        </section>
    )
}

function PaymentLink({ token, order }: { token: string; order: string | null }) {
    const [payment, setPayment] = useState<Payment | null>(null)
    const [error, setError] = useState("")
    const [checking, setChecking] = useState(!!order)
    const [round, setRound] = useState(0)

    useEffect(() => {
        let stopped = false
        let timer: number | undefined
        let checks = 0

        const check = async () => {
            checks++
            try {
                const result = await getPayment(token, order)
                if (stopped) return
                setPayment(result)
                setError("")
                const wait = waitingFor(result)
                if (!wait || (wait === "try" && checks >= MAX_CHECKS_WITHOUT_TRY)) return setChecking(false)
            } catch (e) {
                if (stopped) return
                setError(messageOf(e))
                if (!order) return
            }
            if (checks >= MAX_CHECKS) return setChecking(false)
            timer = window.setTimeout(check, CHECK_EVERY_MS)
        }
        check()

        return () => {
            stopped = true
            window.clearTimeout(timer)
        }
    }, [token, order, round])

    const retry = () => {
        setError("")
        setChecking(!!order)
        setRound((current) => current + 1)
    }

    if (!payment) {
        return error ? (
            <div role="alert" className="p-6 sm:p-10">
                <h2 className="text-xl font-bold text-[#10264B]">We could not open this payment</h2>
                <p className="mt-2 text-slate-600">{error}</p>
                <button type="button" onClick={retry} className={`mt-4 cursor-pointer ${linkClass}`}>Try again</button>
            </div>
        ) : (
            <p role="status" className="p-6 text-slate-600 sm:p-10">Loading your payment...</p>
        )
    }

    const next = payment.installments.find((installment) => !installment.paid)
    const split = payment.installments.length > 1
    const wait = waitingFor(payment)
    // Paying again after "try" is safe: it opens the same Cashfree order, which can be paid only once
    const waiting = wait === "bank" || (wait === "try" && checking)

    return (
        <Panels side={
            <>
                <p className="text-sm text-slate-600">{payment.reference}</p>
                <h2 className="mt-1 text-xl font-bold text-[#10264B] sm:text-2xl">{payment.title}</h2>
                <p className="mt-1 text-sm text-slate-600">For {payment.customer_name}</p>
                <dl className="mt-6 divide-y divide-amber-200 border-y border-amber-200 text-sm sm:text-base">
                    {split && payment.installments.map((installment) => (
                        <div key={installment.number} className="flex justify-between gap-4 py-3">
                            <dt className="text-slate-600">
                                Installment {installment.number}
                                {installment.due_date && !installment.paid && (
                                    <span className="block text-xs">Due {new Date(`${installment.due_date}T00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                                )}
                            </dt>
                            <dd className="text-right font-semibold text-slate-900">
                                {rupees(installment.amount)}
                                {installment.paid && <span className="block text-xs text-emerald-700">Paid</span>}
                            </dd>
                        </div>
                    ))}
                    <div className="flex justify-between gap-4 py-3">
                        <dt className="text-slate-600">Total fee</dt>
                        <dd className="font-bold text-slate-900">{rupees(payment.total_amount)}</dd>
                    </div>
                </dl>
            </>
        }>
            <div className="flex h-full flex-col justify-center">
                <div aria-live="polite">
                    {payment.order?.status === "PAID" ? (
                        <Notice tone="good" title={`Payment of ${rupees(payment.order.amount)} received`}>
                            Thank you. Your agreement will be emailed to {payment.customer_email}.
                        </Notice>
                    ) : waiting ? (
                        checking ? (
                            <Notice tone="wait" title="Confirming your payment">
                                Please keep this page open. This usually takes a few seconds.
                            </Notice>
                        ) : (
                            <Notice tone="wait" title="Your bank has not confirmed the payment yet">
                                If money left your account, do not pay again. We keep checking, so you can close this page.{" "}
                                <button type="button" onClick={retry} className="cursor-pointer font-semibold underline">Check again</button>
                            </Notice>
                        )
                    ) : payment.order && payment.status !== "cancelled" && next ? (
                        <Notice tone="bad" title="The payment was not completed">You can try again below.</Notice>
                    ) : null}
                </div>

                {payment.status === "cancelled" && next ? (
                    <Notice tone="bad" title="This payment link was cancelled">Please <Link href="/contact" className="font-semibold underline">contact us</Link> if you still want to pay.</Notice>
                ) : !next ? (
                    payment.order?.status !== "PAID" && <Notice tone="good" title="This payment is complete">There is nothing left to pay.</Notice>
                ) : !waiting ? (
                    <PayForm
                        label={payment.order?.status === "PAID" ? `Pay the next ${rupees(next.amount)}` : `Pay ${rupees(next.amount)}`}
                        onPay={() => openCheckout(token)}
                    />
                ) : null}
            </div>
        </Panels>
    )
}

/** What is still open after coming back from Cashfree: the bank's answer, or whether the customer tried to pay at all. */
function waitingFor({ order }: Payment): "bank" | "try" | null {
    if (!order || order.status === "PAID" || order.status === "FAILED") return null
    if (order.attempt === "PENDING" || order.attempt === "SUCCESS") return "bank"
    return order.attempt === null && order.status === "ACTIVE" ? "try" : null
}

function PaymentForm() {
    const router = useRouter()
    const [amount, setAmount] = useState("")

    const pay = async (form: FormData) => {
        const { token } = await createPayment({
            amount,
            name: String(form.get("name")).trim(),
            email: String(form.get("email")).trim(),
            phone: String(form.get("phone")).replace(/\D/g, "").slice(-10),
        })
        try {
            await openCheckout(token)
        } catch {
            // The payment is saved, so the customer continues on its own page instead of creating a second one
            router.replace(`/payment/?ref=${token}`)
        }
    }

    return (
        <Panels side={
            <>
                <p className="text-sm text-slate-600">Pay to</p>
                <h2 className="mt-1 text-xl font-bold text-[#10264B] sm:text-2xl">Inventour Legal LLP</h2>
                <p className="mt-1 text-sm text-slate-600">LLPIN: ACD-2916</p>
                <p className="mt-6 border-t border-amber-200 pt-6 text-sm text-slate-600">You pay</p>
                <p className="mt-1 break-words text-4xl font-extrabold tracking-tight text-[#10264B] sm:text-5xl">{rupees(Number(amount) || 0)}</p>
                <div className="mt-6 space-y-3 border-t border-amber-200 pt-6 text-sm text-slate-700">
                    <p>Enter the amount our team told you. On the next page you can pay by UPI, card or net banking.</p>
                    <p>Did we send you a payment link? Please use that link instead.</p>
                    <p>Not sure how much to pay? <Link href="/contact" className={linkClass}>Contact us</Link></p>
                </div>
            </>
        }>
                <h3 className="text-xl font-bold text-[#10264B]">Payment details</h3>
                <PayForm label={Number(amount) > 0 ? `Pay ${rupees(amount)}` : "Pay now"} onPay={pay}>
                    <div className="mb-6 grid gap-4 sm:grid-cols-2">
                        <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Amount
                            <span className="relative mt-1.5 block">
                                <span aria-hidden="true" className="absolute inset-y-0 left-4 flex items-center text-xl text-slate-500">₹</span>
                                <input name="amount" inputMode="decimal" autoComplete="off" required maxLength={9} pattern="\d+(\.\d{1,2})?" title="Amount in rupees, for example 1500" placeholder="0" value={amount} onChange={(event) => setAmount(event.target.value.replace(/[^\d.]/g, ""))} className={`${inputClass} pl-10 text-xl font-bold`} />
                            </span>
                        </label>
                        <label className="text-sm font-semibold text-slate-700">Full name
                            <input name="name" autoComplete="name" required minLength={3} maxLength={100} className={`${inputClass} mt-1.5 font-normal`} />
                        </label>
                        <label className="text-sm font-semibold text-slate-700">Mobile number
                            <input name="phone" type="tel" autoComplete="tel" inputMode="tel" required pattern="(\+?91[\s\-]?|0)?[6-9]\d{4}\s?\d{5}" title="10 digit mobile number" className={`${inputClass} mt-1.5 font-normal`} />
                        </label>
                        <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Email for your agreement
                            <input name="email" type="email" autoComplete="email" required maxLength={100} className={`${inputClass} mt-1.5 font-normal`} />
                        </label>
                    </div>
                </PayForm>
        </Panels>
    )
}

/** What is being paid on the left, the form or result on the right. */
function Panels({ side, children }: { side: React.ReactNode; children: React.ReactNode }) {
    return (
        <div className="grid lg:grid-cols-[2fr_3fr]">
            <div className="min-w-0 border-b border-amber-200 bg-amber-50 p-6 sm:p-10 lg:border-b-0 lg:border-r">{side}</div>
            <div className="min-w-0 p-6 sm:p-10">{children}</div>
        </div>
    )
}

function PayForm({ label, onPay, children }: { label: string; onPay: (form: FormData) => Promise<void>; children?: React.ReactNode }) {
    const [busy, setBusy] = useState(false)
    const [accepted, setAccepted] = useState(false)
    const [error, setError] = useState("")

    // Coming back with the browser's back button restores the page as it was, still busy
    useEffect(() => {
        const wake = (event: PageTransitionEvent) => event.persisted && setBusy(false)
        window.addEventListener("pageshow", wake)
        return () => window.removeEventListener("pageshow", wake)
    }, [])

    const submit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (busy || !accepted) return
        setBusy(true)
        setError("")
        try {
            await onPay(new FormData(event.currentTarget))
        } catch (e) {
            setError(messageOf(e))
            setBusy(false)
        }
    }

    return (
        <form onSubmit={submit} className="mt-6">
            {children}
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-300 bg-slate-50 p-4 text-sm text-slate-700 has-checked:border-amber-500 has-checked:bg-amber-50">
                <input type="checkbox" required checked={accepted} onChange={(event) => setAccepted(event.target.checked)} className="h-5 w-5 shrink-0 accent-amber-600" />
                <span>
                    I accept the <Link href="/terms-and-conditions" target="_blank" className={linkClass}>terms and conditions</Link> and the{" "}
                    <Link href="/refund-policy" target="_blank" className={linkClass}>refund policy</Link>.
                </span>
            </label>
            {error && <p role="alert" className="mt-4 text-sm font-semibold text-red-700">{error}</p>}
            <button type="submit" disabled={busy || !accepted} aria-describedby={accepted ? undefined : "terms-hint"} className={`mt-5 w-full rounded-xl bg-brand-green px-8 py-4 text-base font-extrabold text-black transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10264B] focus-visible:ring-offset-2 disabled:bg-slate-200 disabled:text-slate-600 disabled:hover:brightness-100 ${busy ? "cursor-wait" : "cursor-pointer disabled:cursor-not-allowed"}`}>
                {busy ? "Opening secure payment..." : label}
            </button>
            {!accepted && <p id="terms-hint" className="mt-3 text-center text-sm text-slate-600">Accept the terms above to continue.</p>}
        </form>
    )
}

function Notice({ tone, title, children }: { tone: "good" | "wait" | "bad"; title: string; children: React.ReactNode }) {
    const colors = { good: "bg-emerald-50 text-emerald-900", wait: "bg-amber-50 text-amber-900", bad: "bg-red-50 text-red-900" }

    return (
        <div className={`rounded-2xl p-5 ${colors[tone]}`}>
            <h3 className="font-bold">{title}</h3>
            <p className="mt-1 text-sm">{children}</p>
        </div>
    )
}
