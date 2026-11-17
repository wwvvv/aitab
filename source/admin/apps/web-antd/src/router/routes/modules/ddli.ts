import type {RouteRecordRaw} from 'vue-router';
const routes:RouteRecordRaw[]=[
 {name:'Users',path:'/users',component:()=>import('#/views/ddli/index.vue'),meta:{title:'用户管理',icon:'lucide:users',authority:['admin']}},
 {name:'Settings',path:'/settings',component:()=>import('#/views/ddli/index.vue'),meta:{title:'网站设置',icon:'lucide:settings',authority:['admin']}},
 {name:'DefaultDesktop',path:'/default-desktop',component:()=>import('#/views/ddli/index.vue'),meta:{title:'默认桌面',icon:'lucide:layout-dashboard',authority:['admin']}},
 {name:'PublicWebsites',path:'/websites',component:()=>import('#/views/ddli/websites.vue'),meta:{title:'公共网站库',icon:'lucide:globe',authority:['admin']}},
 {name:'PublicWallpapers',path:'/wallpapers',component:()=>import('#/views/ddli/wallpapers.vue'),meta:{title:'公共壁纸',icon:'lucide:image',authority:['admin']}},
 {name:'PublicWidgets',path:'/widgets',component:()=>import('#/views/ddli/widgets.vue'),meta:{title:'组件管理',icon:'lucide:blocks',authority:['admin']}},
 {name:'Billing',path:'/billing',component:()=>import('#/views/ddli/billing.vue'),meta:{title:'积分与计费',icon:'lucide:wallet',authority:['admin']}},
 {name:'Backups',path:'/backups',component:()=>import('#/views/ddli/backups.vue'),meta:{title:'备份记录',icon:'lucide:archive',authority:['admin']}},
];export default routes;
