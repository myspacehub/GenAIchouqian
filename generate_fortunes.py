#!/usr/bin/env python3
"""
为AI灵签生成独特的诗曰、仙机、典故
使用LM Studio的Gemma 4模型
"""

import json
import requests
import time
import sys
from tqdm import tqdm

LM_STUDIO_URL = "http://localhost:1234/v1/chat/completions"
MODEL_NAME = "google/gemma-4-e4b"

def generate_with_gemma(prompt, max_tokens=150):
    """调用Gemma 4生成内容"""
    try:
        response = requests.post(
            LM_STUDIO_URL,
            json={
                "model": MODEL_NAME,
                "messages": [
                    {"role": "system", "content": "你是中华传统文化的专家，请根据给定的签诗和签位信息，生成富有文化底蕴的诗曰、仙机、典故。回复必须简洁，控制在20字以内。"},
                    {"role": "user", "content": prompt}
                ],
                "max_tokens": max_tokens,
                "temperature": 0.9,
                "stream": False
            },
            timeout=120
        )
        if response.status_code == 200:
            return response.json()["choices"][0]["message"]["content"].strip()
        else:
            print(f"Error: {response.status_code} - {response.text}")
            return None
    except Exception as e:
        print(f"Exception: {e}")
        return None

def process_fortune(fortune, fortune_type, total):
    """为单支签生成内容"""
    poem = fortune.get('poem', '')
    level = fortune.get('level', '中平')
    index = fortune.get('index', 0)
    title = fortune.get('title', '')
    
    # 构建提示
    prompt = f"""签种：{fortune_type}，签号：{index}，等级：{level}
签诗：{poem}

请为此签生成三个内容，每个控制在20字以内：
1. 诗曰（一句话诗意描述）
2. 仙机（运势提示）
3. 典故（历史人物故事）

格式：诗曰|仙机|典故"""
    
    result = generate_with_gemma(prompt)
    if result:
        parts = result.split('|')
        if len(parts) >= 3:
            return {
                'shiYue': parts[0].strip(),
                'xianJi': parts[1].strip(),
                'dianGu': parts[2].strip()
            }
    
    # 如果生成失败，使用备用模板
    return generate_fallback(fortune_type, index, level)

def generate_fallback(fortune_type, index, level):
    """生成备用内容（基于签号和等级差异化）"""
    templates = {
        '上上': {'shiYue': f'紫气东来呈吉祥，签号{index}送福忙。', 'xianJi': f'贵人相助，事事顺遂，签号{index}好彩头。', 'dianGu': f'姜子牙渭水垂钓，签号{index}显神威。'},
        '上吉': {'shiYue': f'瑞气盈门照前程，签号{index}报佳音。', 'xianJi': f'时来运转，签号{index}添喜庆。', 'dianGu': f'张良拾履，签号{index}显奇缘。'},
        '中吉': {'shiYue': f'和风细雨润心田，签号{index}保安康。', 'xianJi': f'稳中求进，签号{index}有机缘。', 'dianGu': f'刘备顾茅庐，签号{index}待时机。'},
        '中平': {'shiYue': f'平平淡淡才是真，签号{index}莫强求。', 'xianJi': f'顺其自然，签号{index}待天时。', 'dianGu': f'张飞绣花，签号{index}养精神。'},
        '中凶': {'shiYue': f'风起云涌需谨慎，签号{index}多烦恼。', 'xianJi': f'静心守成，签号{index}避风险。', 'dianGu': f'韩信落难，签号{index}宜低调。'},
        '下下': {'shiYue': f'雪上加霜莫慌张，签号{index}待转机。', 'xianJi': f'耐心等待，签号{index}有转机。', 'dianGu': f'杨志卖刀，签号{index}忍为高。'}
    }
    return templates.get(level, templates['中平'])

def main():
    # 加载签库
    with open('data/fortunes.json', 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    total_fortunes = sum(len(items) for items in data.values())
    print(f"开始生成独特内容，共 {total_fortunes} 支签...")
    
    # 处理每种签
    for fortune_type, fortunes in data.items():
        print(f"\n处理 {fortune_type} ({len(fortunes)} 支)...")
        
        for fortune in tqdm(fortunes, desc=fortune_type):
            # 检查是否需要更新
            index = fortune.get('index', 0)
            level = fortune.get('level', '中平')
            
            # 生成新内容
            new_content = process_fortune(fortune, fortune_type, total_fortunes)
            
            # 更新签数据
            fortune['shiYue'] = new_content['shiYue']
            fortune['xianJi'] = new_content['xianJi']
            fortune['dianGu'] = new_content['dianGu']
            
            # 避免请求过快
            time.sleep(0.5)
    
    # 保存更新后的数据
    with open('data/fortunes.json', 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    
    print("\n✅ 完成！签库已更新")

if __name__ == '__main__':
    main()