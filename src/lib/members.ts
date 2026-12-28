export interface Member {
  slug: string;      
  name: string;     
  avatar: string;   
  

  accounts: {
    twitter?: string;
    instagram?: string;
    tiktok?: string;
    blog: string;
  };


  bio?: string; 

  /** Shown above that platform's posts, e.g. when the backup is incomplete. */
  archiveNotices?: {
    instagram?: string;
  };
}

export const MEMBERS: Member[] = [
  {
    slug: 'kanae',

    name: '白沢かなえ',

    avatar: 'https://res.227wiki.eu.org/members/kanae/profile/avatars/graduated.jpg',

    accounts: {
      instagram: '__shiro227',
      blog: 'https://blog.227wiki.eu.org/categories/%E6%88%90%E5%91%98%E5%8D%9A%E5%AE%A2/%E7%99%BD%E6%B2%A2%E3%81%8B%E3%81%AA%E3%81%88/',
    },

    bio: '土踏まずがないことが密かな悩みです。よろしくお願いします！'
  }, {
    slug: 'moe', 
    
    name: '涼花萌',
    
    avatar: 'https://res.227wiki.eu.org/members/moe/profile/avatars/graduated.jpg',
    
    accounts: {
      twitter: 'moepiyo_227', 
      instagram: 'moepiyo227',
      blog: 'https://blog.227wiki.eu.org/categories/%E6%88%90%E5%91%98%E5%8D%9A%E5%AE%A2/%E6%B6%BC%E8%8A%B1%E8%90%8C/',
    },
    
    bio: 'みなさんにお会いできるのを楽しみに頑張ります！\n鳥と桃が大好きです！' 
  },
  {
    name: "雨夜音",
    slug: "oto",
    avatar: "https://res.227wiki.eu.org/members/oto/profile/avatars/graduated.jpg",
    accounts: {
      twitter: 'oto_amaya227', 
      blog: 'https://blog.227wiki.eu.org/categories/%E6%88%90%E5%91%98%E5%8D%9A%E5%AE%A2/%E9%9B%A8%E5%A4%9C%E9%9F%B3/',
    },
     bio: "分からない事ばかりの未熟者ですが全力で頑張ります。よろしくお願い致します。"
  },
  {
    name: "四条月",
    slug: "luna",
    avatar: "https://res.227wiki.eu.org/members/luna/profile/avatars/graduated.jpg",
    accounts: {
      instagram: 'luna.shijo',
      blog: 'https://blog.227wiki.eu.org/categories/%E6%88%90%E5%91%98%E5%8D%9A%E5%AE%A2/%E5%9B%9B%E6%9D%A1%E6%9C%88/',
    },
    bio: "お月様のように皆さんを照らせる存在でありたいです",
    archiveNotices: {
      instagram: "此成员的 Instagram 备份存在缺失，当前归档并非在其毕业前重新完整抓取。",
    },
  },
  {
    slug: "mao",
    name: "麻丘真央",
    avatar: "https://res.227wiki.eu.org/members/mao/profile/avatars/graduated.jpg",
    accounts: {
      twitter: "mao_asaoka227",
      instagram: "asaoka_mao__",
      tiktok: "mao_asaoka",
      blog: "https://blog.227wiki.eu.org/categories/%E6%88%90%E5%91%98%E5%8D%9A%E5%AE%A2/%E9%BA%BB%E4%B8%98%E7%9C%9F%E5%A4%AE/",
    },
    bio: "家族には宇宙から旅行しに来ている妖精ちゃんと言われています。言い回しが少し変わっていて不思議らしいです。ナナニジファミリーとして皆さんと一緒に幸せになりたいです！応援よろしくお願いします！"
  },
];

export function getMemberBySlug(slug: string): Member | undefined {
  return MEMBERS.find(m => m.slug === slug);
}

export function getAllMembers(): Member[] {
  return MEMBERS;
}
