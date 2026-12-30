/** Splits a menu reply ("Please choose: - A - B") into its text and its options. */
export function parseReply(reply: string): { text: string; options: string[] } {
    const intro: string[] = []
    const options: string[] = []
    for (const line of reply.split("\n")) {
        const option = line.match(/^\s*(?:[-•*]|\d+[.)])\s+(.+?)\s*$/)
        if (option) options.push(option[1].replace(/\*\*/g, ""))
        else intro.push(line)
    }
    const text = intro.join("\n").trim()

    // Other lists (steps, evidence to collect) are information, not choices.
    const isMenu =
        options.length >= 2 &&
        options.length <= 8 &&
        options.every((option) => option.length <= 40) &&
        /\b(choose|select|options?|how can (we|i) (assist|help))\b/i.test(text)
    if (!isMenu) return { text: reply.trim(), options: [] }

    // The visitor was greeted already: do not welcome them a second time.
    return { text: /^welcome to/i.test(text) ? "Sure. Which topic fits best?" : text, options }
}

/** True when the assistant asks for the visitor's name and phone number. */
export function asksForContact(reply: string): boolean {
    return /\bname\b/i.test(reply) && /\b(phone|whatsapp|mobile)\b/i.test(reply) && /\b(share|provide|tell|give|send)\b/i.test(reply)
}
