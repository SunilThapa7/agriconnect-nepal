import React, { useState, useEffect } from 'react';
import { 
  User, 
  ShoppingBag, 
  Heart, 
  Settings, 
  Package, 
  CreditCard, 
  MapPin, 
  Phone, 
  Mail,
  Calendar,
  TrendingUp,
  Star,
  Eye,
  MessageSquare,
  Share2,
  Edit,
  Camera,
  Bell,
  Shield,
  HelpCircle
} from 'lucide-react';

const UserDashboard = () => {
  const [activeTab, setActiveTab] = useState('profile');
  const [user, setUser] = useState({
    name: 'Ramesh Thapa',
    email: 'ramesh@example.com',
    phone: '+977 9841234567',
    address: 'Chitwan, Nepal',
    joinDate: '2024-01-15',
    avatar: 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=150&h=150&dpr=1',
    verified: true
  });

  const [orders, setOrders] = useState([
    { id: 1, items: 'Tomato Seeds, Agricultural Hoe', total: 770, status: 'delivered', date: '2025-01-15' },
    { id: 2, items: 'Organic Compost', total: 450, status: 'processing', date: '2025-01-18' },
    { id: 3, items: 'Rice Seeds', total: 250, status: 'pending', date: '2025-01-20' }
  ]);

  const [posts, setPosts] = useState([
    { id: 1, image: 'https://images.pexels.com/photos/2933243/pexels-photo-2933243.jpeg', caption: 'Great harvest this season!', likes: 45, comments: 12, date: '2025-01-20' },
    { id: 2, image: 'https://images.pexels.com/photos/1002703/pexels-photo-1002703.jpeg', caption: 'Organic tomatoes ready!', likes: 67, comments: 23, date: '2025-01-18' }
  ]);

  const [wishlist, setWishlist] = useState([
    { id: 1, name: 'Drip Irrigation Kit', price: 2500, image: 'https://images.pexels.com/photos/1459459/pexels-photo-1459459.jpeg' },
    { id: 2, name: 'Garden Fork', price: 850, image: 'https://images.pexels.com/photos/90763/garden-trug-garden-tools-pliers-90763.jpeg' }
  ]);

  const TabButton = ({ id, label, icon: Icon, count }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
        activeTab === id
          ? 'bg-primary-600 text-white'
          : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
      }`}
    >
      <Icon className="h-5 w-5" />
      <span>{label}</span>
      {count && (
        <span className={`text-xs px-2 py-0.5 rounded-full ${
          activeTab === id ? 'bg-white/20' : 'bg-gray-200 dark:bg-gray-600'
        }`}>
          {count}
        </span>
      )}
    </button>
  );

  const ProfileTab = () => (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
        {/* Cover Photo */}
        <div className="h-32 bg-gradient-to-r from-primary-600 to-accent-600 relative">
          <button className="absolute top-4 right-4 bg-black/20 text-white p-2 rounded-full hover:bg-black/30">
            <Camera className="h-4 w-4" />
          </button>
        </div>
        
        {/* Profile Info */}
        <div className="px-6 pb-6">
          <div className="flex flex-col md:flex-row items-center md:items-end -mt-16 mb-6">
            <div className="relative">
              <img
                src={user.avatar}
                alt={user.name}
                className="w-32 h-32 rounded-full border-4 border-white dark:border-gray-800 object-cover"
              />
              <button className="absolute bottom-2 right-2 bg-primary-600 text-white p-2 rounded-full hover:bg-primary-700">
                <Camera className="h-4 w-4" />
              </button>
            </div>
            <div className="md:ml-6 text-center md:text-left">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{user.name}</h1>
              <p className="text-gray-600 dark:text-gray-400">{user.email}</p>
              <div className="flex items-center justify-center md:justify-start mt-2">
                <MapPin className="h-4 w-4 text-gray-500 mr-1" />
                <span className="text-gray-500 dark:text-gray-400">{user.address}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Personal Information</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={user.name}
                    className="input w-full"
                    readOnly
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={user.email}
                    className="input w-full"
                    readOnly
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={user.phone}
                    className="input w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Address
                  </label>
                  <textarea
                    value={user.address}
                    className="input w-full"
                    rows="3"
                  />
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Account Statistics</h3>
              <div className="space-y-4">
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-300">Total Orders</span>
                    <span className="font-semibold text-gray-900 dark:text-white">{orders.length}</span>
                  </div>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-300">Posts Shared</span>
                    <span className="font-semibold text-gray-900 dark:text-white">{posts.length}</span>
                  </div>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-300">Member Since</span>
                    <span className="font-semibold text-gray-900 dark:text-white">
                      {new Date(user.joinDate).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-300">Account Status</span>
                    <span className="flex items-center text-green-600 dark:text-green-400">
                      <Shield className="h-4 w-4 mr-1" />
                      Verified
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col md:flex-row gap-4">
            <button className="btn btn-primary flex items-center justify-center">
              <Edit className="h-4 w-4 mr-2" />
              Edit Profile
            </button>
            <button className="btn btn-secondary flex items-center justify-center">
              <Settings className="h-4 w-4 mr-2" />
              Account Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const OrdersTab = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">My Orders</h2>
        <select className="input">
          <option>All Orders</option>
          <option>Pending</option>
          <option>Processing</option>
          <option>Delivered</option>
        </select>
      </div>

      <div className="space-y-4">
        {orders.map((order) => (
          <div key={order.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Order #{order.id}
                </h3>
                <p className="text-gray-600 dark:text-gray-400">{order.items}</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-gray-900 dark:text-white">रू {order.total}</p>
                <span className={`px-2 py-1 text-xs rounded-full ${
                  order.status === 'delivered' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200' :
                  order.status === 'processing' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200' :
                  'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200'
                }`}>
                  {order.status}
                </span>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500 dark:text-gray-400">
                Ordered on {order.date}
              </span>
              <div className="flex space-x-2">
                <button className="btn btn-secondary text-sm">View Details</button>
                {order.status === 'delivered' && (
                  <button className="btn btn-primary text-sm">Reorder</button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const PostsTab = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">My Posts</h2>
        <button className="btn btn-primary">Create New Post</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {posts.map((post) => (
          <div key={post.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
            <img
              src={post.image}
              alt="Post"
              className="w-full h-48 object-cover"
            />
            <div className="p-4">
              <p className="text-gray-900 dark:text-white mb-3">{post.caption}</p>
              <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
                <div className="flex items-center space-x-4">
                  <span className="flex items-center">
                    <Heart className="h-4 w-4 mr-1" />
                    {post.likes}
                  </span>
                  <span className="flex items-center">
                    <MessageSquare className="h-4 w-4 mr-1" />
                    {post.comments}
                  </span>
                </div>
                <span>{post.date}</span>
              </div>
              <div className="mt-3 flex space-x-2">
                <button className="btn btn-secondary text-sm flex-1">
                  <Eye className="h-4 w-4 mr-1" />
                  View
                </button>
                <button className="btn btn-secondary text-sm">
                  <Edit className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const WishlistTab = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">My Wishlist</h2>
        <span className="text-gray-500 dark:text-gray-400">{wishlist.length} items</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {wishlist.map((item) => (
          <div key={item.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
            <img
              src={item.image}
              alt={item.name}
              className="w-full h-48 object-cover"
            />
            <div className="p-4">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">{item.name}</h3>
              <p className="text-lg font-bold text-primary-600 dark:text-primary-400 mb-3">
                रू {item.price}
              </p>
              <div className="flex space-x-2">
                <button className="btn btn-primary text-sm flex-1">Add to Cart</button>
                <button className="btn btn-secondary text-sm">Remove</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const SettingsTab = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Account Settings</h2>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Notifications</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Email Notifications</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Receive updates via email</p>
              </div>
              <input type="checkbox" className="toggle" defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">SMS Alerts</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Get SMS for important updates</p>
              </div>
              <input type="checkbox" className="toggle" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Push Notifications</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Browser notifications</p>
              </div>
              <input type="checkbox" className="toggle" defaultChecked />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Privacy</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Profile Visibility</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Who can see your profile</p>
              </div>
              <select className="input text-sm">
                <option>Public</option>
                <option>Friends Only</option>
                <option>Private</option>
              </select>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Show Online Status</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Let others see when you're online</p>
              </div>
              <input type="checkbox" className="toggle" defaultChecked />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Security</h3>
          <div className="space-y-4">
            <button className="btn btn-secondary w-full text-left">
              <Shield className="h-4 w-4 mr-2" />
              Change Password
            </button>
            <button className="btn btn-secondary w-full text-left">
              <Phone className="h-4 w-4 mr-2" />
              Two-Factor Authentication
            </button>
            <button className="btn btn-secondary w-full text-left">
              <Eye className="h-4 w-4 mr-2" />
              Login Activity
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Support</h3>
          <div className="space-y-4">
            <button className="btn btn-secondary w-full text-left">
              <HelpCircle className="h-4 w-4 mr-2" />
              Help Center
            </button>
            <button className="btn btn-secondary w-full text-left">
              <MessageSquare className="h-4 w-4 mr-2" />
              Contact Support
            </button>
            <button className="btn btn-secondary w-full text-left">
              <Star className="h-4 w-4 mr-2" />
              Rate Our App
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            My Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage your account and track your activities
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mb-8 overflow-x-auto">
          <TabButton id="profile" label="Profile" icon={User} />
          <TabButton id="orders" label="Orders" icon={ShoppingBag} count={orders.length} />
          <TabButton id="posts" label="My Posts" icon={MessageSquare} count={posts.length} />
          <TabButton id="wishlist" label="Wishlist" icon={Heart} count={wishlist.length} />
          <TabButton id="settings" label="Settings" icon={Settings} />
        </div>

        {/* Tab Content */}
        <div>
          {activeTab === 'profile' && <ProfileTab />}
          {activeTab === 'orders' && <OrdersTab />}
          {activeTab === 'posts' && <PostsTab />}
          {activeTab === 'wishlist' && <WishlistTab />}
          {activeTab === 'settings' && <SettingsTab />}
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;