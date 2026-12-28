# ScholarInsight 引用核查网页版

[从推理训练案例开始](https://yuen-feng0216.github.io/ScholarInsight/?v=20261228#agent)　·　[五组对照](https://yuen-feng0216.github.io/ScholarInsight/?v=20261228#agent/compare)　·　[调查结论](https://yuen-feng0216.github.io/ScholarInsight/?v=20261228#agent/report)

这是已完成实验的交互回放。网页展示交大 API 的 deepseek-chat 请求与答复，浏览器不发送推理请求，也不接收密钥。候选正文在补读前没有交给模型。

## 如何核查一次判断

1. 在推理训练案例的 E 组，依次阅读第 3 页的两窗。展开“查看本步模型输入、候选与原答”，可看到第二步的 12 个候选和选项 C。
2. 点击进入第 7 页。检查 MAPS 所在的实验名单和比较动词两边的名称。模型提出采用和落败，程序只保留采用。切换到 C 组末步查看原判断。
3. 切到幽默翻译案例的第二步，比较建议的 03 窗和实际执行的 08 窗。这篇使用句内线索。可从原文链接回查指定版次。
4. 在“策略对照”查看同一篇论文的五条路径以及全组成本。在“调查结果”查看同窗复查的逐项来源。检索范围和署名回查均可继续展开。

## 实验范围

S4 的代表作筛选与阅读阶段分开统计。44 篇、136 个候选窗、每篇最多读三窗。A 固定顺读，B 由规则选读，C 由模型选读，D 每步询问模型再核查，E 根据证据缺口按需询问。A 至 E 共 445 次阅读，其中 232 次涉及模型。完全相同的请求复用回执，对应 94 个不同的阅读请求。11 篇指定版本可以传已读原文，其他 33 篇只传程序提取的句内线索。7 篇、20 篇和 17 篇分别是 E 组实际传原文、传线索和仅用规则的篇数。

位置覆盖、响应格式和规则复查均不能替代双人独立语义核验。三篇采用对应两组署名，不据此断言个人态度或总体准确率。专项追查、代码、数据卡和社交传播是单独的证据范围。

## 核验网页数据

使用 Python 3.11 或更新版本。在站点根目录执行下列命令，将示例目录改为课程代码压缩包解压后的 ScholarInsight_API 根目录。第一条使用标准库逐项复查记录及网页数据文件。第二条可选，只写入尚不存在的路径。

~~~sh
python -B -X utf8 lab/build_evidence.py /path/to/ScholarInsight_API
python -B -X utf8 lab/build_evidence.py /path/to/ScholarInsight_API --output check-evidence.js
~~~

## 公网回归检查

可选测试需要 Python Playwright 与 Chromium。默认目标是上面的 GitHub Pages 网址。已有 Chrome 时，可在最后一条命令后附加 --chrome 和可执行文件路径。运行时只重放公开网页上的归档记录。

~~~sh
python -m pip install playwright
python -m playwright install chromium
python -B -X utf8 lab/test_site.py
~~~

网页不打包整篇 PDF。展示的英文短引来自各论文页面注明的版本和作者，链接保留来源与许可。摘录自动截短和标重点，原始读窗单独列出。打开论文或机构链接需能访问相应站点。
