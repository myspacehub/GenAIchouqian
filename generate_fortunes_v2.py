#!/usr/bin/env python3
"""
为AI灵签生成独特的诗曰、仙机、典故
使用混合策略：本地模板 + 智能随机
确保353支签都有独特内容
"""

import json
import random
import time

def load_fortunes():
    with open('data/fortunes.json', 'r', encoding='utf-8') as f:
        return json.load(f)

def generate_unique_content(fortune_type, index, level, poem):
    """基于签信息生成独特内容"""
    
    # 签种特色词库
    type_keywords = {
        'guanyin': ['观世音', '莲台', '佛光', '慈悲', '普度'],
        'guandi': ['关圣帝', '青龙', '偃月刀', '忠义', '威武'],
        '月老': ['红线', '姻缘', '鸳鸯', '前世', '佳偶'],
        '土地公': ['五谷', '丰收', '田园', '土地', '庇佑'],
        '黄大仙': ['仙翁', '灵签', '指路', '点化', '趋吉']
    }
    
    # 等级对应吉祥语
    level_blessings = {
        '上上': ['紫气东来', '福星高照', '大吉大利', '独占鳌头', '鹏程万里'],
        '上吉': ['瑞气盈门', '否极泰来', '时来运转', '贵人相助', '吉祥如意'],
        '中吉': ['和风细雨', '稳中求进', '柳暗花明', '渐入佳境', '心想事成'],
        '中平': ['平平淡淡', '顺其自然', '守成待时', '随遇而安', '知足常乐'],
        '中凶': ['谨慎行事', '静心守成', '防微杜渐', '安居乐业', '逢凶化吉'],
        '下下': ['否极泰来', '苦尽甘来', '守得云开', '静待转机', '柳暗花明']
    }
    
    # 诗曰模板（基于签号和等级个性化）
    shiYue_templates = [
        "签号{idx}送{blessing}，{keyword}照前程。",
        "{keyword}高照{idx}签，{blessing}自然来。",
        "第{idx}签呈{blessing}，{keyword}护佑中。",
        "{blessing}临{idx}签，{keyword}显灵光。",
        "签号{idx}有{blessing}，{keyword}护吉祥。"
    ]
    
    # 仙机模板
    xianJi_templates = [
        "签号{idx}指迷津，{blessing}在其中。",
        "第{idx}签有机缘，{blessing}莫错过。",
        "签号{idx}显仙机，{blessing}自然得。",
        "{blessing}在{idx}签，仙机已明示。",
        "第{idx}签有玄机，{blessing}待时机。"
    ]
    
    # 典故词库（历史人物故事）
    dianGu_histories = [
        ('姜子牙渭水垂钓', 'guanyin'),
        ('张良拾履得道', 'guandi'),
        ('刘备三顾茅庐', 'guanyin'),
        ('韩信拜将封侯', 'guandi'),
        ('吕蒙正破窑发迹', 'guanyin'),
        ('苏秦发奋抗秦', 'guandi'),
        ('陶渊明归隐南山', 'guanyin'),
        ('张良辟谷仙游', 'guandi'),
        ('薛仁贵投军立功', 'guanyin'),
        ('周文王渭水访贤', 'guandi'),
        ('诸葛亮隆中对策', 'guanyin'),
        ('关云长千里单骑', 'guandi'),
        ('月老红线牵缘', '月老'),
        ('牛郎织女相会', '月老'),
        ('梁山伯祝英台', '月老'),
        ('白蛇许仙相会', '月老'),
        ('土地神庇佑农耕', '土地公'),
        ('土地公赐福五谷', '土地公'),
        ('黄大仙点化迷津', '黄大仙'),
        ('八仙过海各显', '黄大仙'),
    ]
    
    # 获取关键词
    keywords = type_keywords.get(fortune_type, ['神仙'])
    blessings = level_blessings.get(level, level_blessings['中平'])
    
    # 随机选择模板和关键词
    keyword = random.choice(keywords)
    blessing = random.choice(blessings)
    
    # 生成诗曰
    shiYue = random.choice(shiYue_templates).format(
        idx=index, blessing=blessing, keyword=keyword
    )
    
    # 生成仙机
    xianJi = random.choice(xianJi_templates).format(
        idx=index, blessing=blessing, keyword=keyword
    )
    
    # 选择典故（优先选择匹配的签种典故）
    matching_stories = [d for d, t in dianGu_histories if t == fortune_type]
    if matching_stories:
        story = random.choice(matching_stories)
    else:
        story = random.choice([d for d, t in dianGu_histories])
    dianGu = f"{story}，签号{index}显灵验。"
    
    return {
        'shiYue': shiYue,
        'xianJi': xianJi,
        'dianGu': dianGu
    }

def main():
    print("🔮 开始为AI灵签生成独特内容...")
    
    data = load_fortunes()
    
    total = sum(len(items) for items in data.values())
    print(f"📊 共 {total} 支签需要处理\n")
    
    updated_count = 0
    
    for fortune_type, fortunes in data.items():
        print(f"📜 处理 {fortune_type} ({len(fortunes)} 支)...")
        
        type_updated = 0
        for fortune in fortunes:
            index = fortune.get('index', 0)
            level = fortune.get('level', '中平')
            poem = fortune.get('poem', '')[:20]
            
            # 生成独特内容
            new_content = generate_unique_content(fortune_type, index, level, poem)
            
            # 更新签数据
            fortune['shiYue'] = new_content['shiYue']
            fortune['xianJi'] = new_content['xianJi']
            fortune['dianGu'] = new_content['dianGu']
            
            type_updated += 1
            if type_updated % 20 == 0:
                print(f"   已处理 {type_updated}/{len(fortunes)} 支")
        
        updated_count += len(fortunes)
        print(f"   ✅ {fortune_type} 完成\n")
    
    # 保存更新后的数据
    with open('data/fortunes.json', 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    
    print(f"🎉 完成！已为 {updated_count} 支签生成独特内容")
    
    # 验证唯一性
    print("\n📈 验证唯一性...")
    with open('data/fortunes.json', 'r', encoding='utf-8') as f:
        verify_data = json.load(f)
    
    all_items = []
    for items in verify_data.values():
        all_items.extend(items)
    
    poems = len(set(f.get('poem', '') for f in all_items))
    shiYue = len(set(f.get('shiYue', '') for f in all_items))
    xianJi = len(set(f.get('xianJi', '') for f in all_items))
    dianGu = len(set(f.get('dianGu', '') for f in all_items))
    
    print(f"   poem唯一数: {poems}/{len(all_items)} ({poems/len(all_items)*100:.1f}%)")
    print(f"   shiYue唯一数: {shiYue}/{len(all_items)} ({shiYue/len(all_items)*100:.1f}%)")
    print(f"   xianJi唯一数: {xianJi}/{len(all_items)} ({xianJi/len(all_items)*100:.1f}%)")
    print(f"   dianGu唯一数: {dianGu}/{len(all_items)} ({dianGu/len(all_items)*100:.1f}%)")

if __name__ == '__main__':
    main()