let closeTimer;

document.addEventListener('DOMContentLoaded', function () {
    chrome.bookmarks.getTree(function (bookmarkTreeNodes) {
        const container = document.getElementById('bookmark-list');
        // 跳过根节点，直接渲染书签栏和其他书签的内容
        const rootNode = bookmarkTreeNodes[0];
        if (rootNode.children) {
            rootNode.children.forEach(child => {
                dumpTreeNodes(child.children, container);
            });
        }
    });
});

function dumpTreeNodes(bookmarkNodes, container) {
    if (!bookmarkNodes) return;

    for (let i = 0; i < bookmarkNodes.length; i++) {
        const node = bookmarkNodes[i];

        if (node.url) {
            const item = createBookmarkItem(node);
            container.appendChild(item);
        } else if (node.children && node.children.length > 0) {
            const folderWrapper = document.createElement('div');
            folderWrapper.className = 'folder-item';
            
            const titleSpan = document.createElement('span');
            titleSpan.className = 'folder-title';
            titleSpan.textContent = "📁 " + (node.title || "未命名");
            folderWrapper.appendChild(titleSpan);

            const subPanel = document.createElement('div');
            subPanel.className = 'sub-panel';
            dumpTreeNodes(node.children, subPanel);
            folderWrapper.appendChild(subPanel);

            // --- 交互逻辑开始 ---

            // 1. 鼠标移入：显示面板 + 判定方向
            folderWrapper.addEventListener('mouseenter', (e) => {
                clearTimeout(closeTimer);
                
                const brothers = folderWrapper.parentNode.querySelectorAll(':scope > .folder-item');
                brothers.forEach(b => b.classList.remove('active'));
                
                const rect = folderWrapper.getBoundingClientRect();
                const windowWidth = 800; 
                const windowHeight = 600; // 弹出框固定高度
                const panelWidth = 220; 
                const panelHeight = 400; // 对应 CSS 中的 max-height

                // --- 智能判定方向 ---
                
                // 左右判定
                if (windowWidth - rect.right < panelWidth) {
                    subPanel.classList.add('pop-left');
                } else {
                    subPanel.classList.remove('pop-left');
                }

                // 纵向判定：如果下方空间小于面板预估高度，则向上弹出
                if (windowHeight - rect.top < panelHeight) {
                    subPanel.classList.add('pop-top');
                } else {
                    subPanel.classList.remove('pop-top');
                }

                folderWrapper.classList.add('active');
            });
            // 2. 鼠标移出：启动 1.5s 延迟关闭（这就是你漏掉的部分）
            folderWrapper.addEventListener('mouseleave', () => {
                closeTimer = setTimeout(() => {
                    folderWrapper.classList.remove('active');
                }, 500); 
            });

            container.appendChild(folderWrapper);
        }
    }
}

function createBookmarkItem(node) {
    const wrapper = document.createElement('div');
    wrapper.className = 'bookmark-item-wrapper';

    const faviconUrl = new URL(chrome.runtime.getURL("/_favicon/"));
    faviconUrl.searchParams.set("pageUrl", node.url);
    faviconUrl.searchParams.set("size", "32");

    wrapper.innerHTML = `
        <img src="${faviconUrl.toString()}" class="favicon">
        <a href="${node.url}" target="_blank" class="bookmark-link" title="${node.title}">
            ${node.title || node.url}
        </a>
    `;
    return wrapper;
}