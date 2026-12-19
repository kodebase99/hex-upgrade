function initializeBadgeMarquee() {
    const track = document.querySelector('.badge-track');
    const badgeList = track?.querySelector('.badge-list');
    if (!track || !badgeList) return;
    const clone = badgeList.cloneNode(true);
    clone.classList.add('badge-list-clone');
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('a').forEach((link) => {
        link.tabIndex = -1;
    });
    track.append(clone);
}

const sourceInput = document.querySelector('#source-input');
const sourceLabel = document.querySelector('#source-label');
const inputHint = document.querySelector('#input-hint');
const outputHint = document.querySelector('#output-hint');
const resultLabel = document.querySelector('#result-label');
const resultOutput = document.querySelector('#result-output');
const copyButtonLabel = document.querySelector('#copy-button-label');
const stepsCaption = document.querySelector('#steps-caption');
const inputError = document.querySelector('#input-error');
const groupToggle = document.querySelector('#group-toggle');
const zerosToggle = document.querySelector('#zeros-toggle');
const padSelect = document.querySelector('#pad-select');
const stepTrack = document.querySelector('#step-track');
const toast = document.querySelector('#toast');
let reverseMode = false;
let toastTimer;

const hexDigits = '0123456789ABCDEF';
const codeSamples = {
    javascript: "const digits = hex.replace(/\\s+/g, '').replace(/^(?:0x|#)/i, '');\nBigInt(`0x${digits}`).toString(2).padStart(digits.length * 4, '0')",
    python: "digits = ''.join(hex_str.split()).removeprefix('#').removeprefix('0x').removeprefix('0X')\nformat(int(digits, 16), f'0{len(digits) * 4}b')",
    cpp: 'for (char digit : hex)\n    std::cout << std::bitset<4>(std::stoi(std::string(1, digit), nullptr, 16));'
};

function normalizeInput(value) {
    let normalized = value.replace(/\s+/g, '');
    if (reverseMode) {
        normalized = normalized.replace(/^0b/i, '');
        if (!/^[01]*$/.test(normalized)) throw new Error('Use only 0 and 1 for binary input.');
    } else {
        normalized = normalized.replace(/^0x/i, '').replace(/^#/, '');
        if (!/^[0-9a-f]*$/i.test(normalized)) throw new Error('Use hexadecimal digits 0–9 and A–F.');
    }
    return normalized;
}

function binaryFromHex(hex) {
    const nibbles = [...hex].map((digit) => Number.parseInt(digit, 16).toString(2).padStart(4, '0'));
    let bits = nibbles.join('');
    if (!zerosToggle.checked) bits = bits.replace(/^0+(?=.)/, '');
    return { bits: bits || '0', hex };
}

function hexFromBinary(binary) {
    let bits = binary || '0';
    if (!zerosToggle.checked) bits = bits.replace(/^0+(?=.)/, '');
    if (zerosToggle.checked) bits = bits.padStart(Math.ceil(bits.length / 4) * 4, '0');
    bits = padBits(bits);
    const conversionBits = bits.padStart(Math.ceil(bits.length / 4) * 4, '0');
    let hex = '';
    for (let index = 0; index < conversionBits.length; index += 4) {
        hex += Number.parseInt(conversionBits.slice(index, index + 4), 2).toString(16).toUpperCase();
    }
    if (!zerosToggle.checked && !Number(padSelect.value)) hex = hex.replace(/^0+(?=.)/, '');
    return { bits, hex: hex || '0' };
}

function padBits(bits) {
    const width = Number(padSelect.value);
    if (!width) return bits;
    const targetLength = Math.ceil(bits.length / width) * width;
    return bits.padStart(targetLength, '0');
}

function groupBits(bits) {
    if (!groupToggle.checked) return bits;
    const firstGroupLength = bits.length % 4 || 4;
    const groups = [bits.slice(0, firstGroupLength)];
    for (let index = firstGroupLength; index < bits.length; index += 4) groups.push(bits.slice(index, index + 4));
    return groups.join(' ');
}

function groupHex(hex) {
    if (!groupToggle.checked) return hex;
    return hex.replace(/(.{4})(?=.)/g, '$1 ');
}

function makeStepCard(digit, index) {
    const value = Number.parseInt(digit, 16);
    const bits = value.toString(2).padStart(4, '0');
    const card = document.createElement('article');
    card.className = 'step-card';
    const head = document.createElement('div');
    head.className = 'step-card-head';
    const position = document.createElement('span');
    position.textContent = `Digit ${index + 1}`;
    const hex = document.createElement('strong');
    hex.textContent = digit;
    head.append(position, hex);
    const values = document.createElement('div');
    values.className = 'step-values';
    for (const [label, valueText] of [['Decimal', String(value)], ['4-bit binary', bits]]) {
        const item = document.createElement('div');
        const itemLabel = document.createElement('span');
        const itemValue = document.createElement('strong');
        itemLabel.textContent = label;
        itemValue.textContent = valueText;
        item.append(itemLabel, itemValue);
        values.append(item);
    }
    const weights = document.createElement('div');
    weights.className = 'bit-weights';
    [...'8421'].forEach((weight, bitIndex) => {
        const bitWeight = document.createElement('span');
        bitWeight.className = `bit-weight${bits[bitIndex] === '1' ? ' is-set' : ''}`;
        bitWeight.textContent = `${weight} · ${bits[bitIndex]}`;
        weights.append(bitWeight);
    });
    card.append(head, values, weights);
    return card;
}

function renderSteps(hex) {
    stepTrack.replaceChildren();
    if (!hex) {
        const empty = document.createElement('p');
        empty.className = 'empty-steps';
        empty.textContent = 'Enter a value to see each hexadecimal digit mapped to four binary bits.';
        stepTrack.append(empty);
        return;
    }
    [...hex.slice(0, 16)].forEach((digit, index) => stepTrack.append(makeStepCard(digit, index)));
    if (hex.length > 16) {
        const remainder = document.createElement('p');
        remainder.className = 'empty-steps';
        remainder.textContent = `${hex.length - 16} more digit${hex.length === 17 ? '' : 's'} omitted from this breakdown.`;
        stepTrack.append(remainder);
    }
}

function updateTelemetry(bits, decimal) {
    const hasValue = bits.length > 0;
    document.querySelector('#bit-count').textContent = hasValue ? bits.length.toLocaleString() : '—';
    document.querySelector('#byte-count').textContent = hasValue ? Math.ceil(bits.length / 8).toLocaleString() : '—';
    document.querySelector('#decimal-value').textContent = hasValue ? decimal.toString() : '—';
}

function convert() {
    inputError.textContent = '';
    try {
        const normalized = normalizeInput(sourceInput.value);
        if (!normalized) {
            resultOutput.textContent = '';
            updateTelemetry('', 0n);
            renderSteps('');
            return;
        }
        let bits;
        let hex;
        let decimal;
        if (reverseMode) {
            const converted = hexFromBinary(normalized);
            bits = converted.bits;
            hex = converted.hex;
            decimal = BigInt(`0b${normalized || '0'}`);
            resultOutput.textContent = groupHex(hex);
        } else {
            const converted = binaryFromHex(normalized.toUpperCase());
            bits = padBits(converted.bits);
            hex = converted.hex;
            decimal = BigInt(`0x${normalized || '0'}`);
            resultOutput.textContent = groupBits(bits);
        }
        updateTelemetry(bits, decimal);
        renderSteps(hex.toUpperCase());
    } catch (error) {
        resultOutput.textContent = '';
        updateTelemetry('', 0n);
        renderSteps('');
        inputError.textContent = error.message;
    }
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1700);
}

async function copyText(text, successMessage) {
    if (!text) {
        showToast('Nothing to copy');
        return;
    }
    let copied = false;
    try {
        await navigator.clipboard.writeText(text);
        copied = true;
    } catch {
        const temporaryInput = document.createElement('textarea');
        temporaryInput.value = text;
        temporaryInput.style.position = 'fixed';
        temporaryInput.style.opacity = '0';
        document.body.append(temporaryInput);
        temporaryInput.select();
        try {
            copied = document.execCommand('copy');
        } catch {
            copied = false;
        } finally {
            temporaryInput.remove();
        }
    }
    showToast(copied ? successMessage : 'Copy failed. Select and copy the text instead.');
}

function createCopyIcon() {
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox', '0 0 20 20');
    icon.setAttribute('fill', 'none');
    icon.setAttribute('aria-hidden', 'true');
    icon.classList.add('copy-icon');
    const front = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    front.setAttribute('x', '7');
    front.setAttribute('y', '3.5');
    front.setAttribute('width', '9.5');
    front.setAttribute('height', '12');
    front.setAttribute('rx', '1.5');
    const back = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    back.setAttribute('d', 'M13 16.5v.25A1.25 1.25 0 0 1 11.75 18h-7A1.25 1.25 0 0 1 3.5 16.75v-9A1.25 1.25 0 0 1 4.75 6.5H6');
    icon.append(front, back);
    return icon;
}

function setMode() {
    const nextInput = resultOutput.textContent.replace(/\s+/g, '') || sourceInput.value;
    reverseMode = !reverseMode;
    sourceLabel.innerHTML = reverseMode ? 'Binary Input <span>(Base-2)</span>' : 'Hexadecimal Input <span>(Base-16)</span>';
    sourceInput.setAttribute('aria-label', reverseMode ? 'Binary input' : 'Hexadecimal input');
    sourceInput.placeholder = reverseMode ? 'Type a binary value' : 'Type a hexadecimal value';
    inputHint.textContent = reverseMode ? 'BIN' : 'HEX';
    outputHint.textContent = reverseMode ? 'HEX' : 'BIN';
    resultLabel.innerHTML = reverseMode ? 'Hexadecimal Output <span>(Base-16)</span>' : 'Binary Output <span>(Base-2)</span>';
    stepsCaption.textContent = reverseMode ? 'Each 4-bit group maps to one hex digit.' : 'Each hex digit becomes one 4-bit group.';
    document.querySelector('#swap-button').textContent = reverseMode ? 'Swap to Hex → Binary' : 'Swap to Binary → Hex';
    copyButtonLabel.textContent = reverseMode ? 'Copy Hex' : 'Copy Binary';
    sourceInput.value = nextInput;
    convert();
}

function populateTable() {
    const rows = document.querySelector('#conversion-rows');
    for (let value = 0; value < 16; value += 1) {
        const row = document.createElement('tr');
        const values = [hexDigits[value], value.toString(2).padStart(4, '0'), String(value), value.toString(8).padStart(2, '0')];
        values.forEach((valueText, index) => {
            const cell = document.createElement('td');
            if (index === 1) {
                const code = document.createElement('code');
                code.textContent = valueText;
                cell.append(code);
            } else {
                cell.textContent = valueText;
            }
            row.append(cell);
        });
        const copyCell = document.createElement('td');
        const copyButton = document.createElement('button');
        copyButton.type = 'button';
        copyButton.className = 'table-copy';
        copyButton.append(createCopyIcon());
        copyButton.title = `Copy binary for hex ${values[0]}`;
        copyButton.setAttribute('aria-label', `Copy binary for hex ${values[0]}`);
        copyButton.addEventListener('click', () => copyText(values[1], 'Binary value copied'));
        copyCell.append(copyButton);
        row.append(copyCell);
        rows.append(row);
    }
}

sourceInput.addEventListener('input', convert);
[groupToggle, zerosToggle, padSelect].forEach((control) => control.addEventListener('change', convert));
document.querySelectorAll('.sample-chip').forEach((button) => {
    button.addEventListener('click', () => {
        if (reverseMode) setMode();
        sourceInput.value = button.dataset.value;
        sourceInput.focus();
        convert();
    });
});
document.querySelector('#clear-button').addEventListener('click', () => {
    sourceInput.value = '';
    sourceInput.focus();
    convert();
});
document.querySelector('#paste-button').addEventListener('click', async () => {
    try {
        sourceInput.value = await navigator.clipboard.readText();
        sourceInput.focus();
        convert();
    } catch {
        inputError.textContent = 'Clipboard access is unavailable. Paste directly into the input instead.';
    }
});
document.querySelector('#swap-button').addEventListener('click', setMode);
document.querySelector('#copy-button').addEventListener('click', () => copyText(resultOutput.textContent, reverseMode ? 'Hex copied' : 'Binary copied'));
document.querySelector('#download-button').addEventListener('click', () => {
    if (!resultOutput.textContent) {
        showToast('Nothing to download');
        return;
    }
    const file = new Blob([resultOutput.textContent], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    const fileUrl = URL.createObjectURL(file);
    link.href = fileUrl;
    link.download = reverseMode ? 'binary-to-hex.txt' : 'hex-to-binary.txt';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
    showToast('Text file downloaded');
});
document.querySelectorAll('.code-tabs button').forEach((tab, index, tabs) => {
    tab.addEventListener('click', () => {
        tabs.forEach((item) => {
            const selected = item === tab;
            item.setAttribute('aria-selected', String(selected));
            item.tabIndex = selected ? 0 : -1;
        });
        const code = document.querySelector('#code-sample');
        code.textContent = codeSamples[tab.dataset.language];
        code.setAttribute('aria-labelledby', tab.id);
    });
    tab.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        tabs[nextIndex].focus();
        tabs[nextIndex].click();
    });
});
document.querySelector('#copy-code').addEventListener('click', () => copyText(document.querySelector('#code-sample').textContent, 'Snippet copied'));

initializeBadgeMarquee();
populateTable();
convert();
