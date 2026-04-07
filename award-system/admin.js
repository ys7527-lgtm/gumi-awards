// 전역 변수
let awardData = [];
let filteredData = [];
let isEditMode = false;

// DOM 요소
const awardForm = document.getElementById('awardForm');
const editIdInput = document.getElementById('editId');
const inputYear = document.getElementById('inputYear');
const inputMonth = document.getElementById('inputMonth');
const inputType = document.getElementById('inputType');
const inputCategory = document.getElementById('inputCategory');
const inputRecipient = document.getElementById('inputRecipient');
const inputDepartment = document.getElementById('inputDepartment');
const inputReason = document.getElementById('inputReason');
const inputNote = document.getElementById('inputNote');
const submitBtn = document.getElementById('submitBtn');
const cancelEditBtn = document.getElementById('cancelEdit');

const excelFileInput = document.getElementById('excelFile');
const downloadTemplateBtn = document.getElementById('downloadTemplate');
const exportExcelBtn = document.getElementById('exportExcel');
const clearAllDataBtn = document.getElementById('clearAllData');
const yearFilter = document.getElementById('yearFilter');
const monthFilter = document.getElementById('monthFilter');
const typeFilter = document.getElementById('typeFilter');
const categoryFilter = document.getElementById('categoryFilter');
const resetFilterBtn = document.getElementById('resetFilter');
const awardTableBody = document.getElementById('awardTableBody');

// 초기화
document.addEventListener('DOMContentLoaded', () => {
    // 로컬 스토리지에서 데이터 로드
    loadData();
    
    // 이벤트 리스너 등록
    awardForm.addEventListener('submit', handleFormSubmit);
    cancelEditBtn.addEventListener('click', cancelEdit);
    excelFileInput.addEventListener('change', handleFileUpload);
    downloadTemplateBtn.addEventListener('click', downloadTemplate);
    exportExcelBtn.addEventListener('click', exportToExcel);
    clearAllDataBtn.addEventListener('click', clearAllData);
    yearFilter.addEventListener('change', applyFilters);
    monthFilter.addEventListener('change', applyFilters);
    typeFilter.addEventListener('change', applyFilters);
    categoryFilter.addEventListener('change', applyFilters);
    resetFilterBtn.addEventListener('click', resetFilters);

    // 스토리지 이벤트 리스너 (다른 탭에서 데이터 변경 시)
    window.addEventListener('storage', (e) => {
        if (e.key === 'awardData') {
            loadData();
        }
    });
});

// 데이터 로드
function loadData() {
    const savedData = localStorage.getItem('awardData');
    if (savedData) {
        awardData = JSON.parse(savedData);
        // ID 재정렬
        awardData = awardData.map((item, index) => ({
            ...item,
            id: index + 1
        }));
        filteredData = [...awardData];
        updateUI();
    }
}

// 데이터 저장
function saveData() {
    localStorage.setItem('awardData', JSON.stringify(awardData));
    // 스토리지 이벤트 트리거 (다른 탭에 알림)
    window.dispatchEvent(new StorageEvent('storage', {
        key: 'awardData',
        newValue: JSON.stringify(awardData)
    }));
}

// 폼 제출 처리
function handleFormSubmit(e) {
    e.preventDefault();
    
    const data = {
        year: parseInt(inputYear.value),
        month: parseInt(inputMonth.value),
        type: inputType.value,
        category: inputCategory.value,
        recipient: inputRecipient.value.trim(),
        department: inputDepartment.value.trim(),
        reason: inputReason.value.trim(),
        note: inputNote.value.trim()
    };

    if (isEditMode) {
        // 수정 모드
        const editId = parseInt(editIdInput.value);
        const index = awardData.findIndex(item => item.id === editId);
        if (index !== -1) {
            awardData[index] = { ...awardData[index], ...data };
            alert('데이터가 수정되었습니다.');
        }
    } else {
        // 추가 모드
        const newId = awardData.length > 0 ? Math.max(...awardData.map(item => item.id)) + 1 : 1;
        awardData.push({ id: newId, ...data });
        alert('데이터가 추가되었습니다.');
    }

    saveData();
    filteredData = [...awardData];
    updateUI();
    resetForm();
}

// 수정 모드 진입
function enterEditMode(id) {
    const item = awardData.find(item => item.id === id);
    if (!item) return;

    isEditMode = true;
    editIdInput.value = id;
    inputYear.value = item.year;
    inputMonth.value = item.month;
    inputType.value = item.type;
    inputCategory.value = item.category;
    inputRecipient.value = item.recipient;
    inputDepartment.value = item.department || '';
    inputReason.value = item.reason;
    inputNote.value = item.note || '';

    submitBtn.textContent = '✏️ 수정하기';
    submitBtn.classList.remove('btn-add');
    submitBtn.classList.add('btn-update');
    cancelEditBtn.style.display = 'inline-block';

    // 폼으로 스크롤
    document.querySelector('.data-entry-section').scrollIntoView({ behavior: 'smooth' });
}

// 수정 취소
function cancelEdit() {
    isEditMode = false;
    resetForm();
}

// 폼 초기화
function resetForm() {
    isEditMode = false;
    editIdInput.value = '';
    awardForm.reset();
    submitBtn.textContent = '➕ 추가하기';
    submitBtn.classList.remove('btn-update');
    submitBtn.classList.add('btn-add');
    cancelEditBtn.style.display = 'none';
}

// 데이터 삭제
function deleteData(id) {
    if (!confirm('정말로 이 데이터를 삭제하시겠습니까?')) return;

    awardData = awardData.filter(item => item.id !== id);
    // ID 재정렬
    awardData = awardData.map((item, index) => ({
        ...item,
        id: index + 1
    }));

    saveData();
    filteredData = [...awardData];
    updateUI();
    alert('데이터가 삭제되었습니다.');
}

// 전체 데이터 삭제
function clearAllData() {
    if (!confirm('⚠️ 경고!\n\n모든 데이터가 삭제됩니다.\n이 작업은 되돌릴 수 없습니다.\n\n정말로 삭제하시겠습니까?')) return;
    if (!confirm('정말로 확실합니까?')) return;

    awardData = [];
    saveData();
    filteredData = [];
    updateUI();
    alert('모든 데이터가 삭제되었습니다.');
}

// 엑셀 파일 업로드 처리
function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    // XLSX 라이브러리 로드 확인
    if (typeof XLSX === 'undefined') {
        alert('XLSX 라이브러리가 로드되지 않았습니다.\n인터넷 연결을 확인하거나 페이지를 새로고침해주세요.');
        console.error('XLSX library not loaded');
        e.target.value = '';
        return;
    }

    console.log('파일 업로드 시작:', file.name, '크기:', file.size, 'bytes');

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            console.log('파일 읽기 완료, 데이터 파싱 시작...');
            const data = new Uint8Array(event.target.result);
            console.log('데이터 변환 완료, 길이:', data.length);
            
            const workbook = XLSX.read(data, { type: 'array' });
            console.log('워크북 생성 완료:', workbook);
            
            // 시트 존재 확인
            if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
                alert('엑셀 파일에 시트가 없습니다.\n\n올바른 엑셀 파일인지 확인해주세요.');
                return;
            }
            
            console.log('시트 목록:', workbook.SheetNames);
            const firstSheetName = workbook.SheetNames[0];
            const firstSheet = workbook.Sheets[firstSheetName];
            
            if (!firstSheet) {
                alert('첫 번째 시트를 읽을 수 없습니다.\n\n엑셀 파일이 손상되지 않았는지 확인해주세요.');
                return;
            }
            
            const jsonData = XLSX.utils.sheet_to_json(firstSheet);
            console.log('파싱된 데이터:', jsonData.length, '행');

            if (jsonData.length === 0) {
                alert('엑셀 파일에 데이터가 없습니다.\n\n템플릿 다운로드 후 데이터를 입력해주세요.');
                return;
            }

            // 기존 데이터에 추가할지 확인
            const append = awardData.length > 0 && confirm('기존 데이터에 추가하시겠습니까?\n\n확인: 기존 데이터 유지 후 추가\n취소: 기존 데이터 삭제 후 새로 추가');

            if (!append) {
                awardData = [];
            }

            const startId = awardData.length > 0 ? Math.max(...awardData.map(item => item.id)) + 1 : 1;

            // 데이터 변환
            const newData = jsonData.map((row, index) => ({
                id: startId + index,
                year: parseInt(row['연도'] || row['year']) || new Date().getFullYear(),
                month: parseInt(row['월'] || row['month']) || 1,
                type: row['수상유형'] || row['type'] || '',
                category: row['수상부문'] || row['category'] || '',
                recipient: row['수상자'] || row['recipient'] || '',
                department: row['수상자 부서'] || row['department'] || '',
                reason: row['수상사유'] || row['reason'] || '',
                note: row['비고'] || row['note'] || ''
            }));

            awardData = [...awardData, ...newData];
            
            // ID 재정렬
            awardData = awardData.map((item, index) => ({
                ...item,
                id: index + 1
            }));

            saveData();
            filteredData = [...awardData];
            updateUI();
            
            alert(`엑셀 파일에서 ${newData.length}건의 데이터가 로드되었습니다.`);
        } catch (error) {
            console.error('파일 읽기 오류 상세:', error);
            alert('파일을 읽는 중 오류가 발생했습니다.\n\n오류 내용: ' + error.message + '\n\n올바른 엑셀 파일(.xlsx, .xls)인지 확인해주세요.');
        }
    };
    
    reader.onerror = function(error) {
        console.error('FileReader 오류:', error);
        alert('파일을 읽을 수 없습니다. 파일이 손상되지 않았는지 확인해주세요.');
        e.target.value = '';
    };
    
    reader.readAsArrayBuffer(file);
    e.target.value = ''; // 파일 입력 초기화
}

// 엑셀 템플릿 다운로드
function downloadTemplate() {
    const template = [
        {
            '연도': 2024,
            '월': 1,
            '수상유형': '개인',
            '수상부문': 'AI·혁신',
            '수상자': '홍길동',
            '수상자 부서': '개발1팀',
            '수상사유': 'AI 기술 혁신에 기여',
            '비고': ''
        },
        {
            '연도': 2024,
            '월': 1,
            '수상유형': '단체',
            '수상부문': '협력',
            '수상자': '개발팀',
            '수상자 부서': '개발부서',
            '수상사유': '팀 협력을 통한 프로젝트 성공',
            '비고': ''
        },
        {
            '연도': 2024,
            '월': 2,
            '수상유형': '개인',
            '수상부문': '도전',
            '수상자': '김철수',
            '수상자 부서': 'EHS팀',
            '수상사유': '어려운 과제 해결',
            '비고': ''
        },
        {
            '연도': 2024,
            '월': 3,
            '수상유형': '관리자',
            '수상부문': '성장',
            '수상자': '박관리',
            '수상자 부서': '지원센터',
            '수상사유': '팀 성과 향상 리더십',
            '비고': ''
        }
    ];

    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '수상현황');
    
    // 컬럼 너비 설정
    ws['!cols'] = [
        { wch: 8 },  // 연도
        { wch: 6 },  // 월
        { wch: 10 }, // 수상유형
        { wch: 12 }, // 수상부문
        { wch: 15 }, // 수상자
        { wch: 15 }, // 수상자 부서
        { wch: 40 }, // 수상사유
        { wch: 15 }  // 비고
    ];

    XLSX.writeFile(wb, '즉시상_수상현황_템플릿.xlsx');
}

// 엑셀로 내보내기
function exportToExcel() {
    if (awardData.length === 0) {
        alert('내보낼 데이터가 없습니다.');
        return;
    }

    const exportData = awardData.map(item => ({
        '연도': item.year,
        '월': item.month,
        '수상유형': item.type,
        '수상부문': item.category,
        '수상자': item.recipient,
        '수상자 부서': item.department || '',
        '수상사유': item.reason,
        '비고': item.note || ''
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '수상현황');
    
    // 컬럼 너비 설정
    ws['!cols'] = [
        { wch: 8 },  // 연도
        { wch: 6 },  // 월
        { wch: 10 }, // 수상유형
        { wch: 12 }, // 수상부문
        { wch: 15 }, // 수상자
        { wch: 15 }, // 수상자 부서
        { wch: 40 }, // 수상사유
        { wch: 15 }  // 비고
    ];

    const today = new Date();
    const fileName = `즉시상_수상현황_${today.getFullYear()}${(today.getMonth()+1).toString().padStart(2,'0')}${today.getDate().toString().padStart(2,'0')}.xlsx`;
    XLSX.writeFile(wb, fileName);
}

// 필터 적용
function applyFilters() {
    const yearValue = yearFilter.value;
    const monthValue = monthFilter.value;
    const typeValue = typeFilter.value;
    const categoryValue = categoryFilter.value;

    filteredData = awardData.filter(item => {
        const yearMatch = !yearValue || item.year.toString() === yearValue;
        const monthMatch = !monthValue || item.month.toString() === monthValue;
        const typeMatch = !typeValue || item.type === typeValue;
        const categoryMatch = !categoryValue || item.category === categoryValue;
        return yearMatch && monthMatch && typeMatch && categoryMatch;
    });

    updateTable();
    updateStats();
}

// 필터 초기화
function resetFilters() {
    yearFilter.value = '';
    monthFilter.value = '';
    typeFilter.value = '';
    categoryFilter.value = '';
    filteredData = [...awardData];
    updateTable();
    updateStats();
}

// UI 업데이트
function updateUI() {
    updateYearFilter();
    updateTable();
    updateStats();
    updateLastUpdate();
}

// 연도 필터 업데이트
function updateYearFilter() {
    const years = [...new Set(awardData.map(item => item.year))].sort((a, b) => b - a);
    const currentValue = yearFilter.value;
    
    yearFilter.innerHTML = '<option value="">전체</option>';
    years.forEach(year => {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year + '년';
        yearFilter.appendChild(option);
    });
    
    if (years.includes(parseInt(currentValue))) {
        yearFilter.value = currentValue;
    }
}

// 테이블 업데이트
function updateTable() {
    if (filteredData.length === 0) {
        awardTableBody.innerHTML = `
            <tr class="no-data">
                <td colspan="10">
                    <div class="empty-state">
                        <span class="empty-icon">📁</span>
                        <p>데이터가 없습니다</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    awardTableBody.innerHTML = filteredData.map((item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${item.year}</td>
            <td>${item.month}월</td>
            <td><span class="${getTypeClass(item.type)}">${item.type}</span></td>
            <td><span class="${getCategoryClass(item.category)}">${item.category}</span></td>
            <td>${item.recipient}</td>
            <td>${item.department || '-'}</td>
            <td>${item.reason}</td>
            <td>${item.note || '-'}</td>
            <td>
                <div class="table-actions">
                    <button class="btn-edit" onclick="enterEditMode(${item.id})">✏️ 수정</button>
                    <button class="btn-delete" onclick="deleteData(${item.id})">🗑️ 삭제</button>
                </div>
            </td>
        </tr>
    `).join('');
}

// 수상유형별 CSS 클래스 반환
function getTypeClass(type) {
    switch (type) {
        case '개인': return 'type-personal';
        case '단체': return 'type-team';
        case '관리자': return 'type-admin';
        default: return '';
    }
}

// 수상부문별 CSS 클래스 반환
function getCategoryClass(category) {
    switch (category) {
        case 'AI·혁신': return 'category-ai';
        case '도전': return 'category-challenge';
        case '성장': return 'category-growth';
        case '협력': return 'category-coop';
        default: return '';
    }
}

// 통계 업데이트
function updateStats() {
    const total = filteredData.length;
    const personal = filteredData.filter(item => item.type === '개인').length;
    const team = filteredData.filter(item => item.type === '단체').length;
    const admin = filteredData.filter(item => item.type === '관리자').length;

    animateNumber('totalAwards', total);
    animateNumber('personalAwards', personal);
    animateNumber('teamAwards', team);
    animateNumber('adminAwards', admin);
}

// 숫자 애니메이션
function animateNumber(elementId, targetValue) {
    const element = document.getElementById(elementId);
    const startValue = parseInt(element.textContent) || 0;
    const duration = 500;
    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const currentValue = Math.floor(startValue + (targetValue - startValue) * progress);
        element.textContent = currentValue;

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    requestAnimationFrame(update);
}

// 마지막 업데이트 시간
function updateLastUpdate() {
    const now = new Date();
    const formatted = `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일 ${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
    document.getElementById('lastUpdate').textContent = formatted;
}