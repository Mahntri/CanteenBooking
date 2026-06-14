import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardBody, Nav, NavItem, NavLink, TabContent, TabPane, Button } from 'reactstrap';
import classnames from 'classnames';
import RoomStats from '../../../components/BookingRooms/RoomStats';
import RoomFilter from '../../../components/BookingRooms/RoomFilter';
import RoomTable from '../../../components/BookingRooms/RoomTable';
import RoomFormModal from '../../../components/BookingRooms/RoomFormModal';
import RoomDetailModal from '../../../components/BookingRooms/RoomDetailModal';
import ConfirmModal from '../../../components/Common/ConfirmModal';
import { useToast } from '../../../components/Common/ToastNotification';
import Pagination from '../../../components/Common/Pagination';
import BookingCalendar from '../../../components/BookingRooms/BookingCalendar';
import BookingList from '../../../components/BookingRooms/BookingList';
import BookingFormModal from '../../../components/BookingRooms/BookingFormModal';
import BookingDetailModal from '../../../components/BookingRooms/BookingDetailModal';
import meetingRoomService from '../../../services/meetingRoomService';
import meetingBookingService from '../../../services/meetingBookingService';
import './BookingRooms.scss';

const ITEMS_PER_PAGE = 6;

const BookingRooms = () => {
    const { toast } = useToast();

    // Kiểm tra role của user hiện tại
    const authUser = JSON.parse(localStorage.getItem('authUser') || '{}');
    const userRole = authUser.role?.code || authUser.role || '';
    const isAdmin = ['ADMIN', 'SUPERVISOR'].includes(userRole);

    const [activeTab, setActiveTab] = useState('1');

    const [rooms, setRooms] = useState([]);
    const [stats, setStats] = useState({ total: 0, available: 0, occupied: 0, maintenance: 0, inactive: 0 });
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });

    const [search, setSearch] = useState('');
    const [building, setBuilding] = useState('');
    const [floor, setFloor] = useState('');
    const [capacity, setCapacity] = useState('');
    const [status, setStatus] = useState('');

    const [formOpen, setFormOpen] = useState(false);
    const [detailOpen, setDetailOpen] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [bookingModalOpen, setBookingModalOpen] = useState(false); // Modal đặt phòng
    const [selectedRoom, setSelectedRoom] = useState(null);
    const [toggleTarget, setToggleTarget] = useState(null);
    const [maintenanceTarget, setMaintenanceTarget] = useState(null);
    const [maintenanceConfirmOpen, setMaintenanceConfirmOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

    const [bookingConfirmOpen, setBookingConfirmOpen] = useState(false);
    const [bookingActionType, setBookingActionType] = useState(''); // 'APPROVED', 'REJECTED', 'DELETE'
    const [targetBooking, setTargetBooking] = useState(null);
    const [detailBookingOpen, setDetailBookingOpen] = useState(false);
    const [refreshCounter, setRefreshCounter] = useState(0);
    const [editingBooking, setEditingBooking] = useState(null);
    const [selectedDate, setSelectedDate] = useState('');

    const fetchRooms = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            // "Tầng 3" -> 3
            const floorNumber = floor ? Number(floor.replace(/\D/g, '')) : undefined;

            const res = await meetingRoomService.getAll({
                search, building, floor: floorNumber, minCapacity: capacity, status,
                page, limit: ITEMS_PER_PAGE,
            });
            if (res.success) {
                setRooms(res.data);
                setPagination(res.pagination);
            }
        } catch {
            toast.error('Không thể tải danh sách phòng họp');
        } finally {
            setLoading(false);
        }
    }, [search, building, floor, capacity, status]);

    const fetchStats = useCallback(async () => {
        try {
            const res = await meetingRoomService.getStats();
            if (res.success) setStats(res.data);
        } catch {
            // silent
        }
    }, []);

    useEffect(() => {
        document.title = 'Quản lý phòng họp';
        if (activeTab === '1') {
            fetchRooms(1);
            fetchStats();
        }
    }, [fetchRooms, fetchStats, activeTab]);

    const handleReset = () => {
        setSearch('');
        setBuilding('');
        setFloor('');
        setCapacity('');
        setStatus('');
    };

    const handleAdd = () => {
        setSelectedRoom(null);
        setFormOpen(true);
    };

    const handleEdit = (room) => {
        setSelectedRoom(room);
        setFormOpen(true);
    };

    const handleView = (room) => {
        setSelectedRoom(room);
        setDetailOpen(true);
    };

    const handleSave = async (formData) => {
        try {
            let res;
            if (selectedRoom) {
                res = await meetingRoomService.update(selectedRoom.id, formData);
                if (res.success) {
                    toast.success('Cập nhật phòng họp thành công!');
                    fetchRooms(pagination.page);
                    fetchStats();
                    return true;
                }
            } else {
                res = await meetingRoomService.create(formData);
                if (res.success) {
                    toast.success('Thêm phòng họp thành công!');
                    fetchRooms(1);
                    fetchStats();
                    return true;
                }
            }
            toast.error(res.message || 'Có lỗi xảy ra');
        } catch {
            toast.error('Có lỗi xảy ra. Vui lòng thử lại.');
        }
        return false;
    };

    const handleToggleActive = (room) => {
        setToggleTarget(room);
        setConfirmOpen(true);
    };

    const confirmToggle = async () => {
        if (!toggleTarget) return;
        try {
            const res = await meetingRoomService.toggleActive(toggleTarget.id);
            if (res.success) {
                const msg = res.data.status !== 'INACTIVE' ? 'Kích hoạt phòng thành công!' : 'Đã ngưng hoạt động phòng!';
                toast.success(msg);
                fetchRooms(pagination.page);
                fetchStats();
            } else {
                toast.error(res.message || 'Có lỗi xảy ra');
            }
        } catch {
            toast.error('Có lỗi xảy ra. Vui lòng thử lại.');
        } finally {
            setToggleTarget(null);
        }
    };

    const handleToggleMaintenance = (room) => {
        setMaintenanceTarget(room);
        setMaintenanceConfirmOpen(true);
    };

    const confirmMaintenance = async () => {
        if (!maintenanceTarget) return;
        const isMaintenance = maintenanceTarget.status === 'MAINTENANCE';
        const newStatus = isMaintenance ? 'AVAILABLE' : 'MAINTENANCE';
        try {
            const res = await meetingRoomService.updateStatus(maintenanceTarget.id, newStatus);
            if (res.success) {
                const msg = isMaintenance
                    ? `Phòng "${maintenanceTarget.roomName || maintenanceTarget.name}" đã hoạt động trở lại!`
                    : `Phòng "${maintenanceTarget.roomName || maintenanceTarget.name}" đã chuyển sang trạng thái bảo trì!`;
                toast.success(msg);
                fetchRooms(pagination.page);
                fetchStats();
            } else {
                toast.error(res.message || 'Có lỗi xảy ra');
            }
        } catch {
            toast.error('Có lỗi xảy ra. Vui lòng thử lại.');
        } finally {
            setMaintenanceTarget(null);
            setMaintenanceConfirmOpen(false);
        }
    };

    const handleDelete = (room) => {
        setDeleteTarget(room);
        setDeleteConfirmOpen(true);
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            const res = await meetingRoomService.delete(deleteTarget.id);
            if (res.success) {
                toast.success(`Đã xóa phòng "${deleteTarget.roomName || deleteTarget.name}" thành công!`);
                fetchRooms(pagination.page);
                fetchStats();
            } else {
                toast.error(res.message || 'Có lỗi xảy ra khi xóa phòng');
            }
        } catch {
            toast.error('Có lỗi xảy ra. Vui lòng thử lại.');
        } finally {
            setDeleteTarget(null);
            setDeleteConfirmOpen(false);
        }
    };

    const handlePageChange = (page) => {
        fetchRooms(page);
    };

    const toggleTab = tab => {
        if (activeTab !== tab) setActiveTab(tab);
    };

    const refreshTabsData = () => {
        setRefreshCounter(prev => prev + 1);
    };

    const handleUpdateBookingStatus = (booking, newStatus) => {
        setTargetBooking(booking);
        setBookingActionType(newStatus);
        setBookingConfirmOpen(true);
    };

    const handleDeleteBooking = (booking) => {
        setTargetBooking(booking);
        setBookingActionType('DELETE');
        setBookingConfirmOpen(true);
    };

    const confirmBookingAction = async () => {
        if (!targetBooking) return;

        if (bookingActionType === 'DELETE') {
            try {
                const res = await meetingBookingService.delete(targetBooking.bookingId);
                if (res.success) {
                    toast.success('Hủy lịch đặt phòng thành công!');
                    refreshTabsData();
                } else {
                    toast.error(res.message || 'Lỗi khi hủy');
                }
            } catch {
                toast.error('Có lỗi xảy ra');
            }
        } else {
            try {
                const res = await meetingBookingService.updateStatus(targetBooking.bookingId, bookingActionType);
                if (res.success) {
                    toast.success(`Đã ${bookingActionType === 'APPROVED' ? 'duyệt' : 'từ chối'} đặt phòng!`);
                    refreshTabsData();
                } else {
                    toast.error(res.message || 'Lỗi cập nhật');
                }
            } catch {
                toast.error('Có lỗi xảy ra');
            }
        }

        setBookingConfirmOpen(false);
        setTargetBooking(null);
        setBookingActionType('');
    };

    const handleViewBooking = (booking) => {
        setTargetBooking(booking);
        setDetailBookingOpen(true);
    };

    const handleBookRoom = (room = null, date = '') => {
        setSelectedRoom(room);
        setSelectedDate(date);
        setEditingBooking(null);
        setBookingModalOpen(true);
    };

    const handleEditBooking = (booking) => {
        setEditingBooking(booking);
        // Tìm phòng để gán sức chứa max vào Modal
        const roomObj = rooms.find(r => r.id === booking.roomId);
        setSelectedRoom(roomObj || null);
        setBookingModalOpen(true);
    };

    const handleSaveBooking = async (bookingData) => {
        try {
            let res;
            if (bookingData.bookingId) {
                res = await meetingBookingService.update(bookingData.bookingId, bookingData);
            } else {
                res = await meetingBookingService.create(bookingData);
            }

            if (res.success) {
                toast.success(bookingData.bookingId ? 'Cập nhật lịch thành công!' : 'Đặt phòng thành công! (Chờ duyệt)');
                if (activeTab === '2' || activeTab === '3') {
                    refreshTabsData();
                }
                return true;
            } else {
                toast.error(res.message || 'Lỗi đặt phòng');
            }
        } catch {
            toast.error('Có lỗi xảy ra');
        }
        return false;
    };

    return (
        <div className="booking-rooms-page">
            <div className="booking-rooms-header-actions mb-4 d-flex justify-content-between align-items-center">
                <Nav tabs className="booking-rooms-tabs border-0 flex-nowrap overflow-auto hide-scrollbar">
                    <NavItem>
                        <NavLink
                            className={classnames({ active: activeTab === '1' })}
                            onClick={() => { toggleTab('1'); }}
                        >
                            <i className="ri-building-2-line me-2"></i>
                            Danh sách phòng
                        </NavLink>
                    </NavItem>
                    <NavItem>
                        <NavLink
                            className={classnames({ active: activeTab === '2' })}
                            onClick={() => { toggleTab('2'); }}
                        >
                            <i className="ri-calendar-line me-2"></i>
                            Lịch đặt phòng
                        </NavLink>
                    </NavItem>
                    <NavItem>
                        <NavLink
                            className={classnames({ active: activeTab === '3' })}
                            onClick={() => { toggleTab('3'); }}
                        >
                            <i className="ri-file-list-3-line me-2"></i>
                            Quản lý đặt phòng
                        </NavLink>
                    </NavItem>
                </Nav>
                <div className="d-flex gap-2">
                    {isAdmin && (
                        <Button className="btn-add-room-action btn-gradient-blue px-4 rounded-3" onClick={handleAdd}>
                            <i className="ri-add-circle-line me-2"></i>
                            Thêm phòng
                        </Button>
                    )}
                </div>
            </div>

            <TabContent activeTab={activeTab}>
                <TabPane tabId="1">
                    <RoomStats stats={stats} />
                    <Card className="booking-rooms-card">
                        <CardBody>
                            <RoomFilter
                                search={search}
                                onSearch={setSearch}
                                building={building}
                                onBuilding={setBuilding}
                                floor={floor}
                                onFloor={setFloor}
                                capacity={capacity}
                                onCapacity={setCapacity}
                                status={status}
                                onStatus={setStatus}
                                onReset={handleReset}
                            />

                            <RoomTable
                                rooms={rooms}
                                loading={loading}
                                onView={handleView}
                                onEdit={isAdmin ? handleEdit : null}
                                onDelete={isAdmin ? handleDelete : null}
                                onToggleActive={isAdmin ? handleToggleActive : null}
                                onToggleMaintenance={isAdmin ? handleToggleMaintenance : null}
                                onBook={handleBookRoom}
                            />

                            {!loading && pagination.totalPages > 1 && (
                                <div className="mt-4">
                                    <Pagination
                                        currentPage={pagination.page}
                                        totalItems={pagination.total}
                                        pageSize={ITEMS_PER_PAGE}
                                        onPageChange={handlePageChange}
                                    />
                                </div>
                            )}
                        </CardBody>
                    </Card>
                </TabPane>
                <TabPane tabId="2">
                    <div className="mt-3">
                        <BookingCalendar
                            onBookRoom={handleBookRoom}
                            onViewBooking={handleViewBooking}
                            onEditBooking={handleEditBooking}
                            onUpdateStatus={handleUpdateBookingStatus}
                            onDeleteBooking={handleDeleteBooking}
                            refreshTrigger={refreshCounter}
                        />
                    </div>
                </TabPane>
                <TabPane tabId="3">
                    <div className="mt-3">
                        <BookingList
                            onViewBooking={handleViewBooking}
                            onEditBooking={handleEditBooking}
                            onUpdateStatus={handleUpdateBookingStatus}
                            onDeleteBooking={handleDeleteBooking}
                            refreshTrigger={refreshCounter}
                        />
                    </div>
                </TabPane>
            </TabContent>

            <RoomFormModal
                isOpen={formOpen}
                toggle={() => setFormOpen(false)}
                onSave={handleSave}
                room={selectedRoom}
            />

            <RoomDetailModal
                isOpen={detailOpen}
                toggle={() => setDetailOpen(false)}
                room={selectedRoom}
                onEdit={(r) => {
                    setDetailOpen(false);
                    setSelectedRoom(r);
                    setFormOpen(true);
                }}
            />

            <ConfirmModal
                isOpen={confirmOpen}
                toggle={() => { setConfirmOpen(false); setToggleTarget(null); }}
                onConfirm={confirmToggle}
                title={toggleTarget?.status === 'INACTIVE' ? 'Xác nhận kích hoạt' : 'Xác nhận ngưng hoạt động'}
                message={
                    toggleTarget?.status === 'INACTIVE'
                        ? `Phòng "${toggleTarget?.roomName || toggleTarget?.name}" sẽ được kích hoạt trở lại. Bạn có chắc chắn?`
                        : `Phòng "${toggleTarget?.roomName || toggleTarget?.name}" sẽ bị ngưng hoạt động. Bạn có chắc chắn?`
                }
                confirmText={toggleTarget?.status === 'INACTIVE' ? 'Kích hoạt' : 'Ngưng hoạt động'}
                variant={toggleTarget?.status === 'INACTIVE' ? 'success' : 'danger'}
            />

            <ConfirmModal
                isOpen={maintenanceConfirmOpen}
                toggle={() => { setMaintenanceConfirmOpen(false); setMaintenanceTarget(null); }}
                onConfirm={confirmMaintenance}
                title={maintenanceTarget?.status === 'MAINTENANCE' ? 'Xác nhận kết thúc bảo trì' : 'Xác nhận chuyển bảo trì'}
                message={
                    maintenanceTarget?.status === 'MAINTENANCE'
                        ? `Phòng "${maintenanceTarget?.name}" sẽ được mở lại và trở về trạng thái Trống. Bạn có chắc chắn?`
                        : `Phòng "${maintenanceTarget?.name}" sẽ chuyển sang trạng thái Bảo trì và không thể đặt mới. Bạn có chắc chắn?`
                }
                confirmText={maintenanceTarget?.status === 'MAINTENANCE' ? 'Kết thúc bảo trì' : 'Chuyển bảo trì'}
                variant={maintenanceTarget?.status === 'MAINTENANCE' ? 'success' : 'warning'}
            />

            <ConfirmModal
                isOpen={deleteConfirmOpen}
                toggle={() => { setDeleteConfirmOpen(false); setDeleteTarget(null); }}
                onConfirm={confirmDelete}
                title="Xác nhận xóa phòng họp"
                message={`Bạn có chắc chắn muốn xóa phòng "${deleteTarget?.name}"? Hành động này không thể hoàn tác.`}
                confirmText="Xóa"
                variant="danger"
            />

            <BookingFormModal
                isOpen={bookingModalOpen}
                toggle={() => setBookingModalOpen(false)}
                room={selectedRoom}
                editData={editingBooking}
                initialDate={selectedDate}
                onSave={handleSaveBooking}
            />

            <ConfirmModal
                isOpen={bookingConfirmOpen}
                toggle={() => { setBookingConfirmOpen(false); setTargetBooking(null); }}
                onConfirm={confirmBookingAction}
                title={
                    bookingActionType === 'DELETE' ? 'Xác nhận hủy lịch đặt phòng' :
                        bookingActionType === 'APPROVED' ? 'Xác nhận duyệt đặt phòng' :
                            'Xác nhận từ chối đặt phòng'
                }
                message={
                    bookingActionType === 'DELETE' ? `Bạn có chắc chắn muốn hủy lịch đặt phòng "${targetBooking?.title}"?` :
                        bookingActionType === 'APPROVED' ? `Bạn có chắc chắn muốn duyệt lịch đặt phòng "${targetBooking?.title}"?` :
                            `Bạn có chắc chắn muốn từ chối lịch đặt phòng "${targetBooking?.title}"?`
                }
                confirmText={
                    bookingActionType === 'DELETE' ? 'Xác nhận' :
                        bookingActionType === 'APPROVED' ? 'Duyệt' :
                            'Từ chối'
                }
                variant={
                    bookingActionType === 'DELETE' ? 'danger' :
                        bookingActionType === 'APPROVED' ? 'success' :
                            'warning'
                }
            />

            <BookingDetailModal
                isOpen={detailBookingOpen}
                toggle={() => { setDetailBookingOpen(false); setTargetBooking(null); }}
                booking={targetBooking}
                rooms={rooms}
            />
        </div>
    );
};

export default BookingRooms;

