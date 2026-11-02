(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.XiaolinCore=factory();})(typeof window==='undefined'?globalThis:window,function(){
    'use strict';
    const BAD = new Set(['__proto__','prototype','constructor']);
    const importanceLevels=Object.freeze({
        must:Object.freeze({level:'must',label:'必会',hint:'优先掌握：能讲清原理，并结合典型场景回答。'}),
        important:Object.freeze({level:'important',label:'重点',hint:'第二轮巩固：理解常见追问，能说明使用方式与取舍。'}),
        optional:Object.freeze({level:'optional',label:'了解',hint:'按需拓展：掌握基本概念，岗位或项目涉及时再深入。'})
    });
    // Editorial study guidance, not measured interview frequency. Unmatched lessons
    // remain important; supplementary details are checked before core concepts.
    const importanceRules={
        java:{must:/值传递|引用传递|基本.*类型|装箱|拆箱|integer.*缓存|封装.*继承.*多态|重载.*重写|抽象类.*接口|final.*作用|static.*作用|深拷贝.*浅拷贝|什么是泛型|什么是反射|介绍.*异常|异常处理|equals|hashcode|String、StringBuffer|单例|BIO.*NIO/i,optional:/Python|Native|私有对象|非静态内部类可以直接|注解解析的底层|Stream流的并行|Java 进程是怎么跟操作系统/},
        collections:{must:/集合？|Arraylist和LinkedList|ArrayList.*扩容|HashSet.*不重复|HashMap.*(?:原理|线程安全|多线程|扩容|put|负载因子|2的n)|hashmap.*get.*过程|hashmap.*put|ConcurrentHashMap.*(?:实现|线程安全)|BlockingQueue/i,optional:/Hashtable.*(?:底层|实现)|分段锁是可重入|List<>里面填基本数据类型|list如何快速删除/i},
        juc:{must:/线程.*(?:状态|生命周期)|start.*run|sleep.*wait|线程安全|synchronized.*reentrantlock|synchronized锁升级|AQS|Threadlocal|悲观锁.*乐观锁|CAS.*(?:缺点|问题)|vol(?:atile|iatle)|死锁|线程池.*(?:原理|参数|拒接|拒绝)|CountDownLatch|CompletableFuture/i,optional:/Go 的协程|notify 选择哪个|线程池用了哪些设计模式|Synchronized是公平锁/i},
        jvm:{must:/内存模型|内存结构|内存泄漏|内存溢出|创建对象的过程|双亲委派|类加载过程|垃圾回收算法|判断垃圾|fullGC|CMS.*G1|G1.*ZGC|排查|CPU.*飙高/i,optional:/方法区中的方法的执行过程|栈中存的到底|TLAB|Young GC 为什么不用扫描|并发标记时|GC只会对堆/i},
        spring:{must:/核心思想|IoC.*AOP|SpringIoc|依赖注入|AOP.*原理|动态代理|循环依赖|3级缓存|事务.*(?:失效|实现原理|传播)|this调用|Bean的生命周期|Bean.*线程安全|SpringMVC.*处理流程|自动装配原理|Mybatis里的 # 和 \$|限流、熔断和降级/i,optional:/三级缓存的数据结构|静态代理的方式实现AOP|AOP实现有哪些注解|SpringBoot用到哪些设计模式|项目结构是怎么样|原生的mybatis|MyBatis运用了哪些/i},
        mysql:{must:/执行一条SQL|InnoDB.*(?:默认|MyISAM)|innodb.*MyISAM|Buffer Pool|聚簇索引|覆盖索引|索引.*(?:实现|失效|下推|覆盖|优化)|联合索引|B\+树|事务的特性|隔离级别|幻读|MVCC|快照读.*当前读|超卖|有哪些锁|死锁|binlog|undo\s*log|redo\s*log|explain|查询速度很慢|深分页|主从延迟/i,optional:/IP地址如何|Text数据类型|int\(1\)|数据文件大体|叶子节点链表是单向|两次写|组提交|GTID/i},
        redis:{must:/底层的数据结构|Zset.*底层|为什么快|持久化|淘汰策略|过期删除策略|主从同步|哨兵机制原理|集群的模式|分布式锁|缓存一致性|雪崩|击穿|穿透|大key如何解决|热key问题|突然变慢|限流/i,optional:/怎么设置层高|压缩列表|listpack|int、embstr|选主节点的算法|单节点.*并发量|Redis Stream/i},
        network:{must:/HTTP.*HTTPS|HTTPS.*(?:加密|过程)|HTTP.*(?:状态码|方法)|GET.*POST|TCP.*UDP|三次握手过程|为什么需要三次握手|四次挥手过程|关闭连接通常需要四次|2MSL|timewait|CLOSE_WAIT|可靠传输|粘包|流量控制.*拥塞控制|拥塞控制介绍|DNS.*(?:解析|流程)|cookie.*session|token.*session|跨域|打开百度首页|接口超时/i,optional:/host文件|DNS的端口|Nginx位于|SYN.*(?:丢失|重复)|第三次发送的确认包|第二次和第三次挥手之间|ICMP|DNS劫持/i},
        os:{must:/用户态.*内核态|线程和进程的区别|进程.*线程.*协程|并发和并行|进程间通讯|死锁|虚拟内存|虚拟地址|堆和栈|内存泄漏.*内存溢出|io多路复用|select.*poll.*epoll|边缘触发.*水平触发|零拷贝/i,optional:/银行家|段表|上下文保存在哪里|多线程进程调用 fork|brk|工作队列|中断的类型|中断的作用/i},
        data:{must:/数组和链表|哈希表的原理|LRU|B\+树|排序算法.*复杂度|快排原理|快排流程|归并排序的原理|二分查找怎么实现|DFS.*BFS|反转.*链表|链表.*有环|二叉树.*遍历|动态规划|复杂度.*分析/i,optional:/快排这么强|红黑树.*AVL|前缀树|拓扑排序|并查集|0-1 背包/i},
        mq:{must:/为什么需要消息队列|使用场景|重复消费|丢失|可靠性|顺序性|幂等|消息积压|数据一致性|事务消息|本地消息表|消费失败|Kafka.*快/i,optional:/参考哪种设计模式|IndexFile|NameServer|AMQP|prefetch|仲裁队列/i},
        cap:{must:/CAP|BASE|Redis.*分布式锁|锁过期|分布式ID.*方案|雪花算法|分布式事务的解决|本地消息表|接口幂等|RPC.*超时|限流算法|限流、熔断和降级/i,optional:/Paxos|ZAB|有什么框架或技术用了|读取一定是强一致|空回滚|悬挂/i},
        systemdesign:{must:/秒杀|超卖|幂等|消息.*丢失|缓存.*一致性|限流系统|QPS|接口超时/i,optional:/拆分成微服务|可重入的分布式锁/i},
        linux:{must:/常用命令|网络连接|端口被|cpu跑到100|性能瓶颈|查看负载/i,optional:/sed和awk|替换一个文件|匹配行的长度|内存替换的频率/i},
        git:{must:/rebase和merge|合并两个分支|冲突如何解决|reset 和 git revert|敏感信息/i,optional:/tag.*附注|blame|bisect|常用参数|Fork、Clone/i},
        docker:{must:/Docker 和虚拟机|镜像和容器|Dockerfile 常用|数据持久化|网络模式|立刻退出/i,optional:/cgroup v2|docker commit|Kubernetes|无用镜像/i}
    };
    function getImportance(section,topicId=section?.topicId){
        if(section?.kind!=='lesson')return null;
        const rules=Object.prototype.hasOwnProperty.call(importanceRules,topicId)?importanceRules[topicId]:null;
        if(rules?.optional.test(section.title))return importanceLevels.optional;
        if(rules?.must.test(section.title))return importanceLevels.must;
        return importanceLevels.important;
    }
    function invalid(){throw new Error('小林java 阅读记录格式无效');}
    function object(value){if(!value || typeof value!=='object' || Array.isArray(value))invalid();return value;}
    function string(value,max=300){if(typeof value!=='string'||value.length>max)invalid();return value;}
    function normalizeSnapshot(value={version:1}){
        object(value);if(value.version!==1)invalid();
        const entries={};
        for(const [id,entry] of Object.entries(object(value.entries === undefined ? {} : value.entries))){
            string(id);if(BAD.has(id))invalid();object(entry);
            if(entry.done!==undefined&&typeof entry.done!=='boolean'||entry.starred!==undefined&&typeof entry.starred!=='boolean')invalid();
            entries[id]={done:entry.done===true,starred:entry.starred===true,note:string(entry.note === undefined ? '' : entry.note,20000)};
        }
        if(Object.keys(entries).length>5000)invalid();
        let last=null;
        if(value.last!=null){object(value.last);last={topicId:string(value.last.topicId),chapterId:string(value.last.chapterId),sectionId:string(value.last.sectionId === undefined ? '' : value.last.sectionId)};}
        if(value.fontSize!==undefined&&![16,18,20,22].includes(value.fontSize))invalid();
        return {version:1,entries,last,fontSize:value.fontSize || 18};
    }
    function createIndex(catalog){
        const topics=catalog.topics,sections=topics.flatMap(topic=>topic.sections.map(section=>({...section,topicId:topic.id,topicTitle:topic.title,chapterTitle:topic.chapters.find(c=>c.id===section.chapterId)?.title || ''})));
        const byId=new Map(sections.map(s=>[s.id,s])),byTopic=new Map(topics.map(t=>[t.id,t]));
        if(byId.size!==sections.length)throw Error('重复的小林java 小节');
        return {topics,sections,lessons:sections.filter(s=>s.kind==='lesson'),byId,byTopic,groups:catalog.groups};
    }
    function search(index,query,filter='all',snapshot={entries:{}}){
        const terms=String(query || '').trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
        return index.sections.filter(section=>{
            const entry=snapshot.entries[section.id] || {};
            if(filter==='starred'&&!entry.starred||filter==='notes'&&!entry.note?.trim())return false;
            const text=[section.title,section.chapterTitle,section.topicTitle,filter==='notes'?entry.note:''].join(' ').toLocaleLowerCase();
            return terms.every(term=>text.includes(term));
        });
    }
    function progress(index,state,topicId){
        const lessons=topicId?index.lessons.filter(s=>s.topicId===topicId):index.lessons;
        return {done:lessons.filter(s=>state.entries[s.id]?.done).length,total:lessons.length};
    }
    return {normalizeSnapshot,createIndex,search,progress,getImportance,importanceLevels};
});
