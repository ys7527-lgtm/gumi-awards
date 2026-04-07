from flask import Flask, render_template, jsonify, request, send_file
import os
import json
from datetime import datetime
import io

app = Flask(__name__, template_folder='templates', static_folder='.', static_url_path='')

# 데이터 파일 경로
DATA_FILE = 'award_data.json'

def load_data():
    """데이터 로드"""
    if os.path.exists(DATA_FILE):
        with open(DATA_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    return []

def save_data(data):
    """데이터 저장"""
    with open(DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

@app.route('/')
def index():
    """사용자용 메인 페이지"""
    return render_template('index.html')

@app.route('/admin')
def admin():
    """관리자 페이지"""
    return render_template('admin.html')

@app.route('/api/awards', methods=['GET'])
def get_awards():
    """수상 데이터 조회"""
    data = load_data()
    return jsonify(data)

@app.route('/api/awards', methods=['POST'])
def add_award():
    """수상 데이터 추가"""
    data = load_data()
    new_item = request.json
    
    # ID 생성
    max_id = max([item.get('id', 0) for item in data], default=0)
    new_item['id'] = max_id + 1
    
    data.append(new_item)
    save_data(data)
    
    return jsonify({'success': True, 'id': new_item['id']})

@app.route('/api/awards/<int:award_id>', methods=['PUT'])
def update_award(award_id):
    """수상 데이터 수정"""
    data = load_data()
    
    for i, item in enumerate(data):
        if item.get('id') == award_id:
            data[i] = request.json
            data[i]['id'] = award_id
            save_data(data)
            return jsonify({'success': True})
    
    return jsonify({'success': False, 'message': '데이터를 찾을 수 없습니다.'}), 404

@app.route('/api/awards/<int:award_id>', methods=['DELETE'])
def delete_award(award_id):
    """수상 데이터 삭제"""
    data = load_data()
    
    for i, item in enumerate(data):
        if item.get('id') == award_id:
            del data[i]
            # ID 재정렬
            for j, item in enumerate(data):
                item['id'] = j + 1
            save_data(data)
            return jsonify({'success': True})
    
    return jsonify({'success': False, 'message': '데이터를 찾을 수 없습니다.'}), 404

@app.route('/api/awards/clear', methods=['POST'])
def clear_awards():
    """전체 데이터 삭제"""
    save_data([])
    return jsonify({'success': True})

@app.route('/api/awards/import', methods=['POST'])
def import_awards():
    """데이터 일괄 가져오기"""
    data = load_data()
    new_items = request.json.get('items', [])
    append = request.json.get('append', False)
    
    if not append:
        data = []
    
    max_id = max([item.get('id', 0) for item in data], default=0)
    
    for i, item in enumerate(new_items):
        max_id += 1
        item['id'] = max_id
        data.append(item)
    
    # ID 재정렬
    for j, item in enumerate(data):
        item['id'] = j + 1
    
    save_data(data)
    return jsonify({'success': True, 'count': len(new_items)})

@app.route('/api/stats')
def get_stats():
    """통계 데이터 조회"""
    data = load_data()
    
    total = len(data)
    personal = len([item for item in data if item.get('type') == '개인'])
    team = len([item for item in data if item.get('type') == '단체'])
    admin = len([item for item in data if item.get('type') == '관리자'])
    
    # 수상부문별 통계
    ai = len([item for item in data if item.get('category') == 'AI·혁신'])
    challenge = len([item for item in data if item.get('category') == '도전'])
    growth = len([item for item in data if item.get('category') == '성장'])
    cooperation = len([item for item in data if item.get('category') == '협력'])
    
    # 월별 통계
    monthly = {}
    for i in range(1, 13):
        monthly[i] = len([item for item in data if item.get('month') == i])
    
    # 이달의 통계
    today = datetime.now()
    current_month_awards = [item for item in data if item.get('year') == today.year and item.get('month') == today.month]
    
    return jsonify({
        'total': total,
        'personal': personal,
        'team': team,
        'admin': admin,
        'category': {
            'ai': ai,
            'challenge': challenge,
            'growth': growth,
            'cooperation': cooperation
        },
        'monthly': monthly,
        'current_month': {
            'count': len(current_month_awards),
            'personal': len([item for item in current_month_awards if item.get('type') == '개인']),
            'team': len([item for item in current_month_awards if item.get('type') == '단체']),
            'admin': len([item for item in current_month_awards if item.get('type') == '관리자'])
        }
    })

if __name__ == '__main__':
    # 샘플 데이터 생성
    if not os.path.exists(DATA_FILE):
        sample_data = [
            {"id": 1, "year": 2024, "month": 1, "type": "개인", "category": "AI·혁신", "recipient": "홍길동", "department": "개발1팀", "reason": "AI 기술 혁신에 기여", "note": ""},
            {"id": 2, "year": 2024, "month": 1, "type": "단체", "category": "협력", "recipient": "개발1팀", "department": "개발부서", "reason": "팀 협력을 통한 프로젝트 성공", "note": ""},
            {"id": 3, "year": 2024, "month": 2, "type": "개인", "category": "도전", "recipient": "김철수", "department": "EHS팀", "reason": "어려운 과제 해결", "note": ""},
            {"id": 4, "year": 2024, "month": 2, "type": "관리자", "category": "성장", "recipient": "박관리", "department": "지원센터", "reason": "팀 성과 향상 리더십", "note": ""},
            {"id": 5, "year": 2024, "month": 3, "type": "개인", "category": "AI·혁신", "recipient": "이영희", "department": "개발2팀", "reason": "프로세스 자동화 개선", "note": ""},
            {"id": 6, "year": 2024, "month": 3, "type": "단체", "category": "협력", "recipient": "EHS팀", "department": "안전관리부", "reason": "안전 관리 시스템 구축", "note": ""},
            {"id": 7, "year": 2024, "month": 4, "type": "개인", "category": "성장", "recipient": "최수진", "department": "지원센터", "reason": "업무 효율성 개선", "note": ""},
            {"id": 8, "year": 2024, "month": 4, "type": "단체", "category": "도전", "recipient": "지원센터", "department": "구미지원센터", "reason": "고객 만족도 향상", "note": ""},
            {"id": 9, "year": 2026, "month": 4, "type": "개인", "category": "AI·혁신", "recipient": "정혁신", "department": "개발1팀", "reason": "생성형 AI 활용 프로세스 개선", "note": ""},
            {"id": 10, "year": 2026, "month": 4, "type": "단체", "category": "협력", "recipient": "구미팀", "department": "구미지원센터", "reason": "부서간 협업 강화", "note": ""}
        ]
        save_data(sample_data)
    
    app.run(debug=True, host='0.0.0.0', port=5000)