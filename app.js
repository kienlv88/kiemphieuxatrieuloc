/* ============================================
   KIỂM PHIẾU BẦU CỬ - APP LOGIC
   ============================================ */

// =================== INTRO SPLASH SCREEN ===================
let introTimer = null;
let introStartTime = null;
const INTRO_DURATION = 5000; // 5 seconds

function initIntro() {
    const introScreen = document.getElementById('intro-screen');
    if (!introScreen) return;

    // Create particles
    createIntroParticles();

    // Start progress bar
    introStartTime = Date.now();
    updateIntroProgress();

    // Auto-dismiss after 5 seconds
    introTimer = setTimeout(() => {
        dismissIntro();
    }, INTRO_DURATION);
}

function createIntroParticles() {
    const container = document.getElementById('introParticles');
    if (!container) return;

    const particleCount = 30;
    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'intro-particle';

        const size = Math.random() * 4 + 2;
        const isGold = Math.random() > 0.4;
        const color = isGold
            ? `rgba(255, 215, 0, ${Math.random() * 0.6 + 0.2})`
            : `rgba(200, 16, 46, ${Math.random() * 0.5 + 0.2})`;

        particle.style.cssText = `
            width: ${size}px;
            height: ${size}px;
            background: ${color};
            left: ${Math.random() * 100}%;
            bottom: -10px;
            animation-duration: ${Math.random() * 4 + 3}s;
            animation-delay: ${Math.random() * 3}s;
            box-shadow: 0 0 ${size * 3}px ${color};
        `;
        container.appendChild(particle);
    }
}

function updateIntroProgress() {
    const progressBar = document.getElementById('introProgressBar');
    if (!progressBar) return;

    const elapsed = Date.now() - introStartTime;
    const progress = Math.min((elapsed / INTRO_DURATION) * 100, 100);
    progressBar.style.width = progress + '%';

    if (progress < 100) {
        requestAnimationFrame(updateIntroProgress);
    }
}

function dismissIntro() {
    const introScreen = document.getElementById('intro-screen');
    const mainApp = document.getElementById('main-app');
    if (!introScreen || !mainApp) return;

    // Clear timer
    if (introTimer) {
        clearTimeout(introTimer);
        introTimer = null;
    }

    // Fade out intro
    introScreen.classList.add('fade-out');

    // Show main app
    mainApp.style.display = 'block';
    mainApp.style.opacity = '0';
    mainApp.style.transition = 'opacity 0.6s ease';

    setTimeout(() => {
        mainApp.style.opacity = '1';
    }, 300);

    // Remove intro from DOM after animation
    setTimeout(() => {
        introScreen.remove();
    }, 1000);
}

function skipIntro() {
    dismissIntro();
}

// Start intro when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    initIntro();
});

// =================== DATA STORE ===================
const STORAGE_KEY = 'kiemphieu_data';

const LEVEL_LABELS = {
    QH: 'Đại biểu Quốc hội',
    HDNDTinh: 'Đại biểu HĐND Tỉnh',
    HDNDXa: 'Đại biểu HĐND cấp Xã'
};

const LEVEL_CSS = {
    QH: 'level-qh',
    HDNDTinh: 'level-hdndtinh',
    HDNDXa: 'level-hdndxa'
};

let appData = loadData();
let currentBallotLevel = 'QH';
let currentHistoryFilter = 'all';

function getDefaultData() {
    return {
        setup: {
            tenDonVi: '',
            ngayBauCu: '',
            tongCuTri: 0,
            tongPhieuPhat: 0,
            candidates: {
                QH: [],
                HDNDTinh: [],
                HDNDXa: []
            },
            soBau: {
                QH: 0,
                HDNDTinh: 0,
                HDNDXa: 0
            }
        },
        ballots: [] // { id, level, selectedCandidates: [], isInvalid: bool, isBlank: bool, timestamp }
    };
}

function loadData() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const data = JSON.parse(raw);
            // Ensure all keys exist
            if (!data.setup) data.setup = getDefaultData().setup;
            if (!data.setup.candidates) data.setup.candidates = { QH: [], HDNDTinh: [], HDNDXa: [] };
            if (!data.setup.soBau) data.setup.soBau = { QH: 0, HDNDTinh: 0, HDNDXa: 0 };
            if (!data.ballots) data.ballots = [];
            return data;
        }
    } catch (e) {
        console.error('Error loading data:', e);
    }
    return getDefaultData();
}

function saveData() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    } catch (e) {
        console.error('Error saving data:', e);
        showToast('Lỗi lưu dữ liệu!', 'error');
    }
}

// =================== TAB NAVIGATION ===================
function switchTab(tabName) {
    // Update buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    // Update content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById('tab-' + tabName).classList.add('active');

    // Refresh data when switching
    if (tabName === 'ballot') {
        renderBallotTab();
    } else if (tabName === 'results') {
        generateResults();
    }
}

// =================== SETUP TAB ===================
function addCandidate(level) {
    const container = document.getElementById('candidates' + level);
    const index = container.children.length + 1;

    const item = document.createElement('div');
    item.className = 'candidate-item';
    item.innerHTML = `
        <span class="candidate-number">${index}</span>
        <input type="text" placeholder="Họ và tên ứng cử viên" class="candidate-name">
        <button class="btn-remove" onclick="removeCandidate(this, '${level}')" title="Xóa">×</button>
    `;
    container.appendChild(item);
}

function removeCandidate(btn, level) {
    const item = btn.closest('.candidate-item');
    item.style.animation = 'slideOut 0.3s ease forwards';
    setTimeout(() => {
        item.remove();
        renumberCandidates(level);
    }, 300);
}

function renumberCandidates(level) {
    const container = document.getElementById('candidates' + level);
    const items = container.querySelectorAll('.candidate-item');
    items.forEach((item, i) => {
        item.querySelector('.candidate-number').textContent = i + 1;
    });
}

function saveSetup() {
    const tenDonVi = document.getElementById('tenDonVi').value.trim();
    const ngayBauCu = document.getElementById('ngayBauCu').value;
    const tongCuTri = parseInt(document.getElementById('tongCuTri').value) || 0;
    const tongPhieuPhat = parseInt(document.getElementById('tongPhieuPhat').value) || 0;

    if (!tenDonVi) {
        showToast('Vui lòng nhập tên đơn vị bầu cử!', 'error');
        return;
    }

    // Gather candidates for each level
    const candidates = {};
    const soBau = {};
    let hasError = false;

    ['QH', 'HDNDTinh', 'HDNDXa'].forEach(level => {
        const container = document.getElementById('candidates' + level);
        const inputs = container.querySelectorAll('.candidate-name');
        const names = [];
        inputs.forEach(input => {
            const name = input.value.trim();
            if (name) names.push(name);
        });
        candidates[level] = names;

        const soBauInput = document.getElementById('soBau' + level);
        soBau[level] = parseInt(soBauInput.value) || 0;

        if (names.length > 0 && soBau[level] <= 0) {
            showToast(`Vui lòng nhập số đại biểu được bầu cho ${LEVEL_LABELS[level]}!`, 'error');
            hasError = true;
        }

        if (soBau[level] > names.length && names.length > 0) {
            showToast(`Số đại biểu được bầu không thể lớn hơn số ứng viên (${LEVEL_LABELS[level]})!`, 'error');
            hasError = true;
        }
    });

    if (hasError) return;

    const totalCandidates = candidates.QH.length + candidates.HDNDTinh.length + candidates.HDNDXa.length;
    if (totalCandidates === 0) {
        showToast('Vui lòng thêm ít nhất một ứng cử viên!', 'error');
        return;
    }

    appData.setup = {
        tenDonVi,
        ngayBauCu,
        tongCuTri,
        tongPhieuPhat,
        candidates,
        soBau
    };
    saveData();
    showToast('✅ Đã lưu thiết lập thành công!', 'success');
    switchTab('ballot');
}

function loadSetupToForm() {
    const s = appData.setup;
    document.getElementById('tenDonVi').value = s.tenDonVi || '';
    document.getElementById('ngayBauCu').value = s.ngayBauCu || '';
    document.getElementById('tongCuTri').value = s.tongCuTri || '';
    document.getElementById('tongPhieuPhat').value = s.tongPhieuPhat || '';

    ['QH', 'HDNDTinh', 'HDNDXa'].forEach(level => {
        const container = document.getElementById('candidates' + level);
        container.innerHTML = '';
        const soBauInput = document.getElementById('soBau' + level);
        soBauInput.value = s.soBau[level] || '';

        if (s.candidates[level]) {
            s.candidates[level].forEach((name, i) => {
                const item = document.createElement('div');
                item.className = 'candidate-item';
                item.innerHTML = `
                    <span class="candidate-number">${i + 1}</span>
                    <input type="text" placeholder="Họ và tên ứng cử viên" class="candidate-name" value="${escapeHtml(name)}">
                    <button class="btn-remove" onclick="removeCandidate(this, '${level}')" title="Xóa">×</button>
                `;
                container.appendChild(item);
            });
        }
    });
}

// =================== BALLOT TAB ===================
function renderBallotTab() {
    updateBallotStats();
    renderBallotCandidates();
    renderBallotHistory();
}

function updateBallotStats() {
    const total = appData.ballots.length;
    const levelBallots = appData.ballots.filter(b => b.level === currentBallotLevel);
    const valid = levelBallots.filter(b => !b.isInvalid).length;
    const invalid = levelBallots.filter(b => b.isInvalid).length;

    document.getElementById('totalBallots').textContent = levelBallots.length;
    document.getElementById('validBallots').textContent = valid;
    document.getElementById('invalidBallots').textContent = invalid;
}

function selectLevel(level) {
    currentBallotLevel = level;
    document.querySelectorAll('.level-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.level === level);
    });
    renderBallotCandidates();
    updateBallotStats();
}

function renderBallotCandidates() {
    const level = currentBallotLevel;
    const candidates = appData.setup.candidates[level] || [];
    const soBau = appData.setup.soBau[level] || 0;

    // Ballot info
    const infoEl = document.getElementById('ballotInfo');
    if (candidates.length === 0) {
        infoEl.innerHTML = '⚠️ Chưa thiết lập ứng cử viên cho cấp này. Vui lòng quay lại tab <strong>Thiết lập</strong>.';
    } else {
        infoEl.innerHTML = `
            <strong>${LEVEL_LABELS[level]}</strong> — 
            Số ứng viên: <strong>${candidates.length}</strong> · 
            Số đại biểu được bầu: <strong>${soBau}</strong> · 
            Tối đa chọn <strong>${soBau}</strong> ứng viên
        `;
    }

    // Candidate checkboxes
    const container = document.getElementById('ballotCandidates');
    container.innerHTML = '';

    candidates.forEach((name, i) => {
        const div = document.createElement('div');
        div.className = 'ballot-candidate';
        div.dataset.index = i;
        div.onclick = function() { toggleBallotCandidate(this); };
        div.innerHTML = `
            <span class="ballot-candidate-num">${i + 1}</span>
            <span class="ballot-check"></span>
            <span class="ballot-candidate-name">${escapeHtml(name)}</span>
        `;
        container.appendChild(div);
    });

    // Reset invalid checkbox
    document.getElementById('markInvalid').checked = false;
}

function toggleBallotCandidate(el) {
    if (document.getElementById('markInvalid').checked) return;

    const level = currentBallotLevel;
    const soBau = appData.setup.soBau[level] || 0;
    const isSelected = el.classList.contains('selected');

    if (!isSelected) {
        const currentSelected = document.querySelectorAll('.ballot-candidate.selected').length;
        if (currentSelected >= soBau) {
            showToast(`Chỉ được chọn tối đa ${soBau} ứng viên!`, 'warning');
            return;
        }
    }

    el.classList.toggle('selected');
    const check = el.querySelector('.ballot-check');
    check.textContent = el.classList.contains('selected') ? '✓' : '';
}

function toggleInvalid() {
    const isInvalid = document.getElementById('markInvalid').checked;
    const candidates = document.querySelectorAll('.ballot-candidate');

    if (isInvalid) {
        candidates.forEach(c => {
            c.classList.remove('selected');
            c.querySelector('.ballot-check').textContent = '';
            c.style.opacity = '0.4';
            c.style.pointerEvents = 'none';
        });
    } else {
        candidates.forEach(c => {
            c.style.opacity = '1';
            c.style.pointerEvents = 'auto';
        });
    }
}

function saveBallot() {
    const level = currentBallotLevel;
    const candidates = appData.setup.candidates[level] || [];
    const isInvalid = document.getElementById('markInvalid').checked;

    if (candidates.length === 0) {
        showToast('Chưa thiết lập ứng cử viên cho cấp này!', 'error');
        return;
    }

    const selectedIndexes = [];
    document.querySelectorAll('.ballot-candidate.selected').forEach(el => {
        selectedIndexes.push(parseInt(el.dataset.index));
    });

    const isBlank = !isInvalid && selectedIndexes.length === 0;

    const ballot = {
        id: Date.now() + Math.random(),
        level: level,
        selectedCandidates: selectedIndexes,
        isInvalid: isInvalid,
        isBlank: isBlank,
        timestamp: new Date().toISOString()
    };

    appData.ballots.push(ballot);
    saveData();

    const statusText = isInvalid ? 'KHÔNG HỢP LỆ' : (isBlank ? 'PHIẾU TRẮNG' : 'HỢP LỆ');
    const toastType = isInvalid ? 'error' : (isBlank ? 'warning' : 'success');
    const levelBallotCount = appData.ballots.filter(b => b.level === level).length;
    showToast(`Phiếu #${levelBallotCount} (${LEVEL_LABELS[level]}) — ${statusText}`, toastType);

    clearBallot();
    updateBallotStats();
    renderBallotHistory();
}

function clearBallot() {
    document.querySelectorAll('.ballot-candidate').forEach(c => {
        c.classList.remove('selected');
        c.querySelector('.ballot-check').textContent = '';
        c.style.opacity = '1';
        c.style.pointerEvents = 'auto';
    });
    document.getElementById('markInvalid').checked = false;
}

// =================== BALLOT HISTORY ===================
function renderBallotHistory() {
    const container = document.getElementById('ballotHistory');
    let ballots = [...appData.ballots].reverse();

    if (currentHistoryFilter !== 'all') {
        ballots = ballots.filter(b => b.level === currentHistoryFilter);
    }

    if (ballots.length === 0) {
        container.innerHTML = '<p class="empty-state">Chưa có phiếu nào được nhập.</p>';
        return;
    }

    // Count per level for numbering
    const counts = {};
    const allBallots = [...appData.ballots];
    allBallots.forEach((b, i) => {
        if (!counts[b.level]) counts[b.level] = 0;
        counts[b.level]++;
        b._num = counts[b.level];
    });

    container.innerHTML = ballots.map(b => {
        const names = b.selectedCandidates.map(i => appData.setup.candidates[b.level][i]).filter(Boolean).join(', ');
        let statusClass, statusText, itemClass;
        if (b.isInvalid) {
            statusClass = 'status-invalid';
            statusText = 'Không hợp lệ';
            itemClass = 'invalid';
        } else if (b.isBlank) {
            statusClass = 'status-blank';
            statusText = 'Phiếu trắng';
            itemClass = 'blank';
        } else {
            statusClass = 'status-valid';
            statusText = 'Hợp lệ';
            itemClass = 'valid';
        }

        return `
            <div class="history-item ${itemClass}">
                <span class="history-num">#${b._num}</span>
                <span class="history-level ${LEVEL_CSS[b.level]}">${b.level === 'QH' ? 'QH' : (b.level === 'HDNDTinh' ? 'HĐND Tỉnh' : 'HĐND Xã')}</span>
                <span class="history-names">${b.isInvalid ? '(Phiếu không hợp lệ)' : (b.isBlank ? '(Không chọn ai)' : names)}</span>
                <span class="history-status ${statusClass}">${statusText}</span>
                <button class="history-delete" onclick="deleteBallot('${b.id}')" title="Xóa phiếu">🗑️</button>
            </div>
        `;
    }).join('');
}

function filterHistory(filter) {
    currentHistoryFilter = filter;
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.filter === filter);
    });
    renderBallotHistory();
}

function deleteBallot(id) {
    showModal('Xóa phiếu', 'Bạn có chắc chắn muốn xóa phiếu này?', () => {
        appData.ballots = appData.ballots.filter(b => String(b.id) !== String(id));
        saveData();
        updateBallotStats();
        renderBallotHistory();
        showToast('Đã xóa phiếu.', 'success');
    });
}

// =================== RESULTS TAB ===================
function generateResults() {
    renderResultsSummary();
    renderLevelResults('QH');
    renderLevelResults('HDNDTinh');
    renderLevelResults('HDNDXa');
}

function renderResultsSummary() {
    const container = document.getElementById('resultsSummary');
    const s = appData.setup;

    const totalBallots = appData.ballots.length;

    // Per-level stats
    let summaryHTML = `
        <h2 class="card-title">🏛️ Thông tin chung</h2>
        <div style="margin-bottom: 16px; font-size:14px; color: var(--text-secondary); line-height:1.8;">
            <strong>Đơn vị bầu cử:</strong> ${escapeHtml(s.tenDonVi) || '(Chưa thiết lập)'} <br>
            <strong>Ngày bầu cử:</strong> ${s.ngayBauCu ? formatDate(s.ngayBauCu) : '(Chưa thiết lập)'} <br>
            <strong>Tổng số cử tri:</strong> ${s.tongCuTri || 0} <br>
            <strong>Tổng số phiếu phát ra:</strong> ${s.tongPhieuPhat || 0}
        </div>
        <div class="summary-grid">
    `;

    ['QH', 'HDNDTinh', 'HDNDXa'].forEach(level => {
        const levelBallots = appData.ballots.filter(b => b.level === level);
        const valid = levelBallots.filter(b => !b.isInvalid).length;
        const invalid = levelBallots.filter(b => b.isInvalid).length;
        const blank = levelBallots.filter(b => b.isBlank).length;

        summaryHTML += `
            <div class="summary-item">
                <span class="stat-number">${levelBallots.length}</span>
                <span class="stat-label">${LEVEL_LABELS[level]}</span>
                <div style="font-size:11px; color: var(--text-muted); margin-top:4px;">
                    HL: ${valid} · KHL: ${invalid} · Trắng: ${blank}
                </div>
            </div>
        `;
    });

    summaryHTML += '</div>';
    container.innerHTML = summaryHTML;
}

function renderLevelResults(level) {
    const container = document.getElementById('results' + level);
    const candidates = appData.setup.candidates[level] || [];
    const soBau = appData.setup.soBau[level] || 0;

    if (candidates.length === 0) {
        container.innerHTML = '';
        return;
    }

    const levelBallots = appData.ballots.filter(b => b.level === level);
    const validBallots = levelBallots.filter(b => !b.isInvalid);
    const invalidCount = levelBallots.filter(b => b.isInvalid).length;
    const blankCount = levelBallots.filter(b => b.isBlank).length;
    const totalValid = validBallots.length;

    // Count votes for each candidate
    const voteCounts = new Array(candidates.length).fill(0);
    validBallots.forEach(ballot => {
        ballot.selectedCandidates.forEach(idx => {
            if (idx >= 0 && idx < candidates.length) {
                voteCounts[idx]++;
            }
        });
    });

    // Sort candidates by votes (descending)
    const ranked = candidates.map((name, i) => ({
        name,
        index: i,
        votes: voteCounts[i],
        percentage: totalValid > 0 ? ((voteCounts[i] / totalValid) * 100) : 0,
        elected: totalValid > 0 && voteCounts[i] > totalValid * 0.5
    }));

    ranked.sort((a, b) => b.votes - a.votes);

    // Determine elected: top candidates with > 50% valid votes, limited to soBau
    let electedCount = 0;
    ranked.forEach(r => {
        if (r.elected && electedCount < soBau) {
            r.isElected = true;
            electedCount++;
        } else {
            r.isElected = false;
        }
    });

    const titleColors = {
        QH: 'title-qh',
        HDNDTinh: 'title-hdnd-tinh',
        HDNDXa: 'title-hdnd-xa'
    };

    const icons = {
        QH: '🇻🇳',
        HDNDTinh: '🏢',
        HDNDXa: '🏘️'
    };

    container.innerHTML = `
        <div class="card">
            <h2 class="card-title ${titleColors[level]}">${icons[level]} ${LEVEL_LABELS[level]}</h2>
            <div style="margin-bottom:16px; font-size:13px; color: var(--text-secondary); line-height: 1.8;">
                Số đại biểu được bầu: <strong>${soBau}</strong> · 
                Tổng phiếu thu về: <strong>${levelBallots.length}</strong> · 
                Hợp lệ: <strong style="color:var(--success)">${totalValid}</strong> · 
                Không hợp lệ: <strong style="color:var(--danger)">${invalidCount}</strong> · 
                Phiếu trắng: <strong style="color:var(--warning)">${blankCount}</strong>
            </div>
            <div class="results-table-container">
                <table class="results-table">
                    <thead>
                        <tr>
                            <th>STT</th>
                            <th>Họ và tên</th>
                            <th>Số phiếu bầu</th>
                            <th>Tỷ lệ %</th>
                            <th>Biểu đồ</th>
                            <th>Kết quả</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${ranked.map((r, i) => `
                            <tr class="${r.isElected ? 'elected' : ''}">
                                <td>${i + 1}</td>
                                <td><strong>${escapeHtml(r.name)}</strong></td>
                                <td>${r.votes} / ${totalValid}</td>
                                <td><strong>${r.percentage.toFixed(1)}%</strong></td>
                                <td>
                                    <div class="vote-bar-container">
                                        <div class="vote-bar ${r.isElected ? 'elected-bar' : ''}" style="width: ${r.percentage}%"></div>
                                    </div>
                                </td>
                                <td>
                                    ${r.isElected
                                        ? '<span class="elected-badge">Trúng cử</span>'
                                        : '<span class="not-elected-badge">Không trúng cử</span>'}
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function printResults() {
    generateResults();
    setTimeout(() => {
        window.print();
    }, 300);
}

// =================== RESET ===================
function resetAll() {
    showModal(
        '⚠️ Xóa toàn bộ dữ liệu',
        'Tất cả thiết lập và phiếu bầu đã nhập sẽ bị xóa vĩnh viễn. Hành động này không thể hoàn tác!',
        () => {
            appData = getDefaultData();
            saveData();
            loadSetupToForm();
            showToast('Đã xóa toàn bộ dữ liệu.', 'success');
        }
    );
}

// =================== MODAL ===================
function showModal(title, message, onConfirm) {
    const overlay = document.getElementById('modalOverlay');
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalMessage').textContent = message;

    const confirmBtn = document.getElementById('modalConfirm');
    confirmBtn.onclick = () => {
        onConfirm();
        closeModal();
    };

    overlay.classList.add('show');
}

function closeModal() {
    document.getElementById('modalOverlay').classList.remove('show');
}

// =================== TOAST ===================
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// =================== HELPERS ===================
function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

// =================== SLIDEOUT ANIMATION (CSS) ===================
const style = document.createElement('style');
style.textContent = `
    @keyframes slideOut {
        from { opacity: 1; transform: translateX(0); max-height: 60px; }
        to { opacity: 0; transform: translateX(50px); max-height: 0; margin: 0; padding: 0; }
    }
`;
document.head.appendChild(style);

// =================== INIT ===================
document.addEventListener('DOMContentLoaded', () => {
    loadSetupToForm();
});
