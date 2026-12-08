package com.example.hotel.services;

import java.util.List;
import com.example.hotel.models.dto.request.RoomRequest;
import com.example.hotel.models.dto.response.RoomResponse;

public interface IRoomService {
    RoomResponse CreateRoom(RoomRequest request);

    List<RoomResponse> GetAll();

    RoomResponse UpdateRoom(Integer id, RoomRequest request);

    void DeletedRoom(Integer id);

    /** Dọn phòng xong: Đang dọn dẹp -> Trống */
    RoomResponse CompleteCleaning(Integer id);

    /** Sửa chữa xong: Đang sửa chữa -> Trống */
    RoomResponse CompleteMaintenance(Integer id);
}