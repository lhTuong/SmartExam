package com.hutech.quizbackend.service;

import java.util.List;

public interface IResultService {

    void softDeleteResults(List<Long> ids);
}
