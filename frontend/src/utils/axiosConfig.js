// Axios配置文件
// 这个文件用于配置axios实例，设置基础URL、请求拦截器和响应拦截器
import axios from 'axios';

// 创建axios实例
const axiosInstance = axios.create({
  baseURL: '/', // 基础URL，根据环境不同可能需要调整
  timeout: 30000, // 请求超时时间（毫秒）
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器
axiosInstance.interceptors.request.use(
  (config) => {
    // 在发送请求之前做些什么
    console.log(`[API Request] ${config.method?.toUpperCase()} ${config.url}`);
    
    // 如果需要添加认证信息，可以在这里添加
    // const token = localStorage.getItem('token');
    // if (token) {
    //   config.headers.Authorization = `Bearer ${token}`;
    // }
    
    return config;
  },
  (error) => {
    // 处理请求错误
    console.error('[API Request Error]', error);
    return Promise.reject(error);
  }
);

// 响应拦截器
axiosInstance.interceptors.response.use(
  (response) => {
    // 2xx 范围内的状态码都会触发该函数
    console.log(`[API Response] ${response.config.method?.toUpperCase()} ${response.config.url}: ${response.status}`);
    
    // 在这里可以统一处理响应数据
    return response;
  },
  (error) => {
    // 超出 2xx 范围的状态码都会触发该函数
    console.error(`[API Response Error] ${error.config?.method?.toUpperCase()} ${error.config?.url}: ${error.response?.status || 'unknown'}`);
    
    // 可以在这里统一处理错误，例如认证失败、服务器错误等
    if (error.response?.status === 401) {
      // 未授权，可能需要跳转到登录页
      console.warn('未授权的请求，可能需要登录');
    } else if (error.response?.status === 500) {
      // 服务器错误
      console.error('服务器内部错误:', error.response.data?.error || error.message);
    }
    
    return Promise.reject(error);
  }
);

export default axiosInstance;

// 导出一些常用的HTTP方法，方便使用
export const { get, post, put, delete: destroy } = axiosInstance;