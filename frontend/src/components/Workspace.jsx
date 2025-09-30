// frontend/src/components/Workspace.jsx
import React, { useState } from 'react';

// 文件系统节点组件（可折叠的目录和文件）
const FileSystemNode = ({ node, onFileClick }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (node.type === 'directory') {
    return (
      <div className="directory-node">
        <div 
          className="directory-header"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <span className={`expand-icon ${isExpanded ? 'expanded' : ''}`}>
            {isExpanded ? '▼' : '►'}
          </span>
          <span className="directory-name">📁 {node.name}</span>
        </div>
        {isExpanded && node.children && node.children.length > 0 && (
          <div className="directory-children">
            {node.children.map(child => (
              <FileSystemNode 
                key={child.path} 
                node={child} 
                onFileClick={onFileClick}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // 文件节点
  return (
    <div 
      className="file-node" 
      onClick={() => onFileClick(node.path)}
      title={`Size: ${formatFileSize(node.size)}
Modified: ${new Date(node.mtime).toLocaleString()}`}
    >
      <span className="file-icon">📄</span>
      <span className="file-name">{node.name}</span>
      {node.size && <span className="file-size">({formatFileSize(node.size)})</span>}
    </div>
  );
};

// 文件大小格式化工具
const formatFileSize = (bytes) => {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// 构建文件树结构
const buildFileTree = (files) => {
  const fileMap = {};
  const root = { name: 'workspace', type: 'directory', children: [] };
  
  // 首先为所有目录创建占位符
  files.forEach(file => {
    if (file.type === 'directory') {
      fileMap[file.path] = { ...file, children: [] };
    }
  });
  
  // 然后处理所有文件和目录，构建层级关系
  files.forEach(file => {
    if (file.type === 'directory') {
      // 查找父目录
      const parts = file.path.split('/');
      if (parts.length === 1) {
        // 根级目录
        root.children.push(fileMap[file.path]);
      } else {
        // 子目录
        const parentPath = parts.slice(0, -1).join('/');
        if (fileMap[parentPath]) {
          fileMap[parentPath].children.push(fileMap[file.path]);
        } else {
          // 如果父目录不存在，放在根目录
          root.children.push(fileMap[file.path]);
        }
      }
    } else {
      // 处理文件
      const parts = file.path.split('/');
      const fileName = parts.pop();
      const filePath = parts.join('/');
      const fileNode = { ...file, name: fileName };
      
      if (filePath === '') {
        // 根级文件
        root.children.push(fileNode);
      } else if (fileMap[filePath]) {
        // 文件在已存在的目录中
        fileMap[filePath].children.push(fileNode);
      } else {
        // 文件路径中的目录不存在，需要创建中间目录
        let currentPath = '';
        let currentNode = root;
        
        for (const part of parts) {
          currentPath = currentPath ? `${currentPath}/${part}` : part;
          let childNode = currentNode.children.find(child => 
            child.type === 'directory' && child.name === part
          );
          
          if (!childNode) {
            childNode = { name: part, type: 'directory', path: currentPath, children: [] };
            currentNode.children.push(childNode);
            fileMap[currentPath] = childNode;
          }
          
          currentNode = childNode;
        }
        
        currentNode.children.push(fileNode);
      }
    }
  });
  
  // 对子节点进行排序：目录在前，文件在后，然后按名称排序
  const sortChildren = (node) => {
    if (node.children) {
      node.children.sort((a, b) => {
        if (a.type === 'directory' && b.type !== 'directory') return -1;
        if (a.type !== 'directory' && b.type === 'directory') return 1;
        // 添加对name属性的空值检查
        const nameA = a.name || '';
        const nameB = b.name || '';
        return nameA.localeCompare(nameB);
      });
      
      // 递归排序子目录
      node.children.forEach(child => {
        if (child.type === 'directory') {
          sortChildren(child);
        }
      });
    }
  };
  
  sortChildren(root);
  return root;
};

function Workspace({ files = [], onFileClick }) {
  // 如果没有文件，显示空状态
  if (!files || files.length === 0) {
    return (
      <div className="workspace-empty">
        <p>No files in workspace</p>
      </div>
    );
  }

  // 构建文件树
  const fileTree = buildFileTree(files);

  return (
    <div className="workspace-container">
      <div className="file-tree">
        {fileTree.children.map(child => (
          <FileSystemNode 
            key={child.path || child.name} 
            node={child} 
            onFileClick={onFileClick}
          />
        ))}
      </div>
    </div>
  );
}

export default Workspace;
